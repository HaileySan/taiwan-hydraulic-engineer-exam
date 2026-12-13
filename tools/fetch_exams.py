#!/usr/bin/env python3
"""從考選部考畢試題查詢平臺下載水利工程技師歷屆試題。

用法：
    python3 tools/fetch_exams.py            # 下載 102～115 年全部
    python3 tools/fetch_exams.py 114 115    # 只下載指定年度

檔案存到 exams/<民國年>/<科目>.pdf，已存在的不重抓。
試題為依法令舉行之考試試題（著作權法第 9 條），來源：考選部。
"""
import subprocess
import sys
import time
from pathlib import Path

BASE = "https://wwwq.moex.gov.tw/exam/wHandExamQandA_File.ashx"
CATEGORY = "002"  # 水利工程技師的類科代碼

# 科目代碼在 107 年與 112 年各換過一次排列。
SUBJECTS_102 = {
    "0407": "水文學", "0408": "大地工程學", "0409": "水資源工程與規劃",
    "0410": "水利工程", "0411": "流體力學", "0412": "渠道水力學",
}
SUBJECTS_107 = {
    "0407": "水文學", "0408": "水資源工程與規劃", "0409": "大地工程學",
    "0410": "渠道水力學", "0411": "流體力學", "0412": "水利工程",
}
SUBJECTS_112 = {
    "0507": "流體力學", "0508": "水資源工程與規劃", "0509": "水文學",
    "0510": "渠道水力學", "0511": "大地工程學", "0512": "水利工程",
}

# 民國年 → (考試代碼, 科目代碼表)
EXAMS = {
    102: ("102180", SUBJECTS_102), 103: ("103170", SUBJECTS_102),
    104: ("104170", SUBJECTS_102), 105: ("105170", SUBJECTS_102),
    106: ("106180", SUBJECTS_102), 107: ("107180", SUBJECTS_107),
    108: ("108180", SUBJECTS_107), 109: ("109180", SUBJECTS_107),
    110: ("110180", SUBJECTS_107), 111: ("111180", SUBJECTS_107),
    112: ("112190", SUBJECTS_112), 113: ("113190", SUBJECTS_112),
    114: ("114180", SUBJECTS_112), 115: ("115180", SUBJECTS_112),
}


def fetch(year: int, root: Path) -> None:
    code, subjects = EXAMS[year]
    out_dir = root / "exams" / str(year)
    out_dir.mkdir(parents=True, exist_ok=True)
    for sid, name in subjects.items():
        target = out_dir / f"{name}.pdf"
        if target.exists():
            print(f"{year} {name}: 已存在")
            continue
        url = f"{BASE}?t=Q&code={code}&c={CATEGORY}&s={sid}&q=1"
        # 用 curl 而不是 urllib：curl 會用系統的憑證庫，在 macOS 上不必另外設定。
        data = subprocess.run(
            ["curl", "-sSL", "-m", "60", "-A", "Mozilla/5.0", url],
            check=True, capture_output=True,
        ).stdout
        if not data.startswith(b"%PDF"):
            print(f"{year} {name}: 不是 PDF，略過（{url}）")
            continue
        target.write_bytes(data)
        print(f"{year} {name}: {len(data) // 1024} KB")
        time.sleep(1)  # 不要對官方網站連續快速請求


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    years = [int(a) for a in sys.argv[1:]] or sorted(EXAMS)
    for year in years:
        if year not in EXAMS:
            print(f"{year}: 沒有設定考試代碼")
            continue
        fetch(year, root)


if __name__ == "__main__":
    main()
