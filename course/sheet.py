# 화면 확인용: course/shot.sh 로 찍은 1440x900 화면에서 그림 칸(x 284~852, y 142~800)만 잘라 여러 장을 한 장에 붙인다
# 쓰는 법: python3 course/sheet.py 결과.png 사진1.png 사진2.png ...   (한 줄에 3장)
import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
cs = [Image.open(f).crop((284, 142, 852, 800)) for f in files]
w, h = cs[0].size; cols = min(3, len(cs)); rows = (len(cs) + cols - 1) // cols
sheet = Image.new("RGB", (w * cols, h * rows), "white")
for i, c in enumerate(cs): sheet.paste(c, ((i % cols) * w, (i // cols) * h))
sheet.save(out); print(out)
