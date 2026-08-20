import sys
import io

try:
    import pdfplumber
except ImportError:
    sys.stderr.write("缺少 pdfplumber，请运行: pip install pdfplumber")
    sys.exit(2)


def main():
    data = sys.stdin.buffer.read()
    if not data:
        sys.stderr.write("empty input")
        sys.exit(1)

    try:
        parts = []
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            for i, page in enumerate(pdf.pages, 1):
                text = (page.extract_text() or "").strip()
                if text:
                    parts.append("## 第 %d 页\n\n%s" % (i, text))
    except Exception as e:
        msg = str(e)
        if "password" in msg.lower() or "encrypted" in msg.lower():
            sys.stderr.write("PDF 已加密，请先解除密码保护")
        else:
            sys.stderr.write("PDF 解析失败: " + msg[:200])
        sys.exit(1)

    out = "\n\n".join(parts).strip()
    if not out:
        sys.stderr.write("PDF 未提取到文字内容（可能是扫描版，需 OCR）")
        sys.exit(3)

    sys.stdout.buffer.write(out.encode("utf-8"))


if __name__ == "__main__":
    main()