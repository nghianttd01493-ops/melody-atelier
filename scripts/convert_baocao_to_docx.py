# -*- coding: utf-8 -*-
"""
Chuyển đổi BAO_CAO_CSDL_VA_HE_THONG.md sang BAO_CAO_CSDL_VA_HE_THONG.docx
theo chuẩn định dạng biểu mẫu FPT Polytechnic (07.01.16-BM/FPL/HDCV/FE).
"""

import os
import re
import docx
from PIL import Image
from docx.shared import Inches, Pt, RGBColor, Mm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MD_PATH = os.path.join(ROOT_DIR, "BAO_CAO_CSDL_VA_HE_THONG.md")
DOCX_PATH = os.path.join(ROOT_DIR, "BAO_CAO_CSDL_VA_HE_THONG.docx")

INLINE_TOKEN_RE = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)")


def set_cell_borders(cell, color="CBD5E1", sz="4"):
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f"</w:tcBorders>"
    )
    tcPr.append(borders)


def set_cell_shading(cell, color_hex):
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shd)


def set_cell_margins(cell, top=65, bottom=65, left=100, right=100):
    tcPr = cell._tc.get_or_add_tcPr()
    mar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f"</w:tcMar>"
    )
    tcPr.append(mar)


def add_inline_runs(paragraph, text, base_size=12, base_bold=False, base_color=RGBColor(0, 0, 0)):
    pos = 0
    for m in INLINE_TOKEN_RE.finditer(text):
        if m.start() > pos:
            r = paragraph.add_run(text[pos : m.start()])
            r.font.name = "Times New Roman"
            r.font.size = Pt(base_size)
            r.font.bold = base_bold
            r.font.color.rgb = base_color
        tok = m.group(0)
        if tok.startswith("**") and tok.endswith("**"):
            r = paragraph.add_run(tok[2:-2])
            r.font.name = "Times New Roman"
            r.font.size = Pt(base_size)
            r.font.bold = True
            r.font.color.rgb = base_color
        elif tok.startswith("`") and tok.endswith("`"):
            r = paragraph.add_run(tok[1:-1])
            r.font.name = "Consolas"
            r.font.size = Pt(max(9.5, base_size - 1.5))
            r.font.bold = base_bold
            r.font.color.rgb = RGBColor(30, 58, 138)
        elif tok.startswith("*") and tok.endswith("*"):
            r = paragraph.add_run(tok[1:-1])
            r.font.name = "Times New Roman"
            r.font.size = Pt(base_size)
            r.font.italic = True
            r.font.bold = base_bold
            r.font.color.rgb = base_color
        pos = m.end()
    if pos < len(text):
        r = paragraph.add_run(text[pos:])
        r.font.name = "Times New Roman"
        r.font.size = Pt(base_size)
        r.font.bold = base_bold
        r.font.color.rgb = base_color


def add_code_block(doc, code_lines, lang=""):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = tbl.cell(0, 0)
    cell.width = Inches(6.3)
    set_cell_shading(cell, "F1F5F9")
    set_cell_borders(cell, "94A3B8", "6")
    set_cell_margins(cell, top=90, bottom=90, left=130, right=130)

    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.08

    if lang.lower() == "mermaid":
        hdr = p.add_run("[Mã nguồn sơ đồ MermaidJS — hiển thị trực tiếp hoặc xuất ảnh từ mermaid.live]\n")
        hdr.font.name = "Times New Roman"
        hdr.font.italic = True
        hdr.font.size = Pt(9.5)
        hdr.font.color.rgb = RGBColor(100, 116, 139)

    body = "\n".join(code_lines)
    run = p.add_run(body)
    run.font.name = "Consolas"
    run.font.size = Pt(8.5)
    run.font.color.rgb = RGBColor(15, 23, 42)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(4)


def add_embedded_image(doc, caption, rel_path):
    img_path = os.path.normpath(os.path.join(ROOT_DIR, rel_path))
    if not os.path.exists(img_path):
        print(f"  ⚠ Missing image: {img_path}")
        return

    with Image.open(img_path) as im:
        w_px, h_px = im.size
    aspect = h_px / max(1, w_px)
    # Fit nicely inside 6.2 in width and <= 6.8 in height so image + caption never split
    width_in = 6.2
    if width_in * aspect > 6.8:
        width_in = 6.8 / aspect

    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_before = Pt(6)
    p_img.paragraph_format.space_after = Pt(3)
    p_img.paragraph_format.keep_with_next = True
    run = p_img.add_run()
    run.add_picture(img_path, width=Inches(width_in))

    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.space_before = Pt(1)
    p_cap.paragraph_format.space_after = Pt(8)
    rc = p_cap.add_run(caption)
    rc.font.name = "Times New Roman"
    rc.font.italic = True
    rc.font.size = Pt(10.5)
    rc.font.color.rgb = RGBColor(51, 65, 85)


def add_markdown_table(doc, table_lines):
    parsed_rows = []
    for raw in table_lines:
        stripped = raw.strip().strip("|")
        cells = [c.strip() for c in stripped.split("|")]
        parsed_rows.append(cells)

    if len(parsed_rows) < 2:
        return

    headers = parsed_rows[0]
    # Skip separator row (---)
    data_rows = parsed_rows[2:]
    num_cols = len(headers)

    tbl = doc.add_table(rows=1 + len(data_rows), cols=num_cols)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER

    # Column width presets for 6.3 inches printable width
    if num_cols == 6:
        col_widths = [0.60, 1.05, 1.50, 1.25, 1.25, 0.65]
    elif num_cols == 5 and headers[0].lower().startswith("thuộc tính"):
        col_widths = [1.15, 1.15, 0.72, 1.48, 1.80]
    elif num_cols == 3 and headers[0].upper() == "STT":
        col_widths = [0.55, 1.55, 4.20]
    elif num_cols == 5 and headers[0].upper() == "STT":
        col_widths = [0.45, 0.75, 1.35, 1.95, 1.80]
    elif num_cols == 4:
        col_widths = [1.25, 1.55, 0.95, 2.55]
    elif num_cols == 3:
        col_widths = [1.45, 1.35, 3.50]
    else:
        col_widths = [6.3 / num_cols] * num_cols

    all_rows = [headers] + data_rows
    for r_idx, row_vals in enumerate(all_rows):
        row = tbl.rows[r_idx]
        trPr = row._tr.get_or_add_trPr()
        trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        if r_idx == 0:
            trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))

        for c_idx in range(num_cols):
            val = row_vals[c_idx] if c_idx < len(row_vals) else ""
            cell = row.cells[c_idx]
            cell.width = Inches(col_widths[c_idx])
            set_cell_borders(cell, "CBD5E1", "4")
            set_cell_margins(cell, top=55, bottom=55, left=80, right=80)

            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.15

            if r_idx == 0:
                set_cell_shading(cell, "1E293B")
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_inline_runs(p, val, base_size=10, base_bold=True, base_color=RGBColor(255, 255, 255))
            else:
                set_cell_shading(cell, "F8FAFC" if r_idx % 2 == 1 else "FFFFFF")
                if val in ("NOT NULL", "NULL", "**PASS**") or (c_idx == 0 and (val.isdigit() or val.startswith("**TC-"))):
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                else:
                    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                txt_color = RGBColor(5, 150, 105) if val == "**PASS**" else RGBColor(15, 23, 42)
                add_inline_runs(p, val, base_size=9.5, base_bold=False, base_color=txt_color)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(4)


def build_cover_page(doc):
    def add_center(text, bold=False, italic=False, size=12, before=0, after=4, color=RGBColor(0, 0, 0)):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(before)
        p.paragraph_format.space_after = Pt(after)
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.bold = bold
        r.font.italic = italic
        r.font.size = Pt(size)
        r.font.color.rgb = color

    add_center("TỔ CHỨC GIÁO DỤC FPT", bold=True, size=13, before=12, after=2)
    add_center("TRƯỜNG CAO ĐẲNG THỰC HÀNH FPT POLYTECHNIC", bold=True, size=14, before=2, after=2)
    add_center("BỘ MÔN CÔNG NGHỆ THÔNG TIN", bold=True, size=13, before=2, after=6)
    add_center("------------------------------------------------", bold=True, size=12, after=36)

    add_center("ĐỒ ÁN TỐT NGHIỆP", bold=True, size=22, after=6, color=RGBColor(194, 65, 12))
    add_center("Ngành: CÔNG NGHỆ THÔNG TIN", bold=True, size=14, after=3)
    add_center("Chuyên ngành: Lập trình Web", italic=True, size=13, after=24)

    add_center("ĐỀ TÀI:", bold=True, size=14, after=4)
    add_center(
        "XÂY DỰNG HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ PHÂN PHỐI NHẠC CỤ\n& THIẾT BỊ ÂM THANH TRỰC TUYẾN MELODY MUSIC (MELODY • ATELIER)",
        bold=True,
        size=15.5,
        after=42,
        color=RGBColor(30, 58, 138),
    )

    meta_lines = [
        ("Giảng viên hướng dẫn: ", "HOÀNG HÀ"),
        ("Sinh viên thực hiện:", ""),
        ("   - ", "Nguyễn Thành Nam"),
        ("   - ", "Lê Hoàng Long"),
        ("   - ", "Trần Minh Tuấn"),
        ("   - ", "Phạm Đức Anh"),
        ("   - ", "Đỗ Quốc Bảo"),
        ("Biểu mẫu báo cáo: ", "07.01.16-BM/FPL/HDCV/FE"),
    ]
    for label, val in meta_lines:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Inches(1.1)
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(3)
        r1 = p.add_run(label)
        r1.font.name = "Times New Roman"
        r1.font.bold = not label.startswith("   -")
        r1.font.size = Pt(12)
        if val:
            r2 = p.add_run(val)
            r2.font.name = "Times New Roman"
            r2.font.bold = label.startswith("Giảng viên")
            r2.font.size = Pt(12)

    add_center("Đà Nẵng, Tháng 11/2026", bold=True, size=12, before=48, after=0)
    doc.add_page_break()


def convert():
    with open(MD_PATH, "r", encoding="utf-8") as f:
        lines = f.read().splitlines()

    doc = docx.Document()

    # A4 page setup matching FPT Polytechnic template
    section = doc.sections[0]
    section.page_width = Mm(210)
    section.page_height = Mm(297)
    section.top_margin = Mm(20)
    section.bottom_margin = Mm(20)
    section.left_margin = Mm(30)
    section.right_margin = Mm(20)
    section.different_first_page_header_footer = True

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.paragraph_format.line_spacing = 1.25
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    # Footer: Left = 07.01.16-BM/FPL/HDCV/FE, Right = PAGE
    footer = section.footer
    f_tbl = footer.add_table(rows=1, cols=2, width=Inches(6.3))
    f_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    for c in f_tbl.rows[0].cells:
        tcPr = c._tc.get_or_add_tcPr()
        tcPr.append(
            parse_xml(
                f'<w:tcBorders {nsdecls("w")}>'
                '<w:top w:val="none"/><w:left w:val="none"/>'
                '<w:bottom w:val="none"/><w:right w:val="none"/>'
                "</w:tcBorders>"
            )
        )
    c0, c1 = f_tbl.cell(0, 0), f_tbl.cell(0, 1)
    c0.width, c1.width = Inches(4.5), Inches(1.8)
    p0 = c0.paragraphs[0]
    r0 = p0.add_run("07.01.16-BM/FPL/HDCV/FE")
    r0.font.name = "Times New Roman"
    r0.font.size = Pt(9.5)
    r0.font.color.rgb = RGBColor(100, 100, 100)

    p1 = c1.paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p1._p.append(parse_xml(r'<w:fldSimple %s w:instr="PAGE"/>' % nsdecls("w")))

    # Cover Page
    build_cover_page(doc)

    # Skip cover block in Markdown until "## LỜI CẢM ƠN"
    start_idx = 0
    for idx, line in enumerate(lines):
        if line.strip().startswith("## LỜI CẢM ƠN"):
            start_idx = idx
            break

    i = start_idx
    n = len(lines)
    page_break_headings = ("## CHƯƠNG ", "## PHỤ LỤC", "## PHẦN MỞ ĐẦU", "## DANH MỤC HÌNH ẢNH")
    last_was_diagram_image = False

    while i < n:
        line = lines[i]
        stripped = line.strip()

        if not stripped or stripped == "---" or stripped.startswith("<div") or stripped == "</div>":
            i += 1
            continue

        # Markdown Image ![caption](path)
        im_match = re.match(r"^!\[([^\]]+)\]\(([^)]+)\)$", stripped)
        if im_match:
            add_embedded_image(doc, im_match.group(1).strip(), im_match.group(2).strip())
            last_was_diagram_image = True
            i += 1
            continue

        # Code / Mermaid fenced block
        if stripped.startswith("```"):
            lang = stripped[3:].strip()
            code_lines = []
            i += 1
            while i < n and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            # In DOCX, skip raw mermaid code text when its visual PNG was already embedded right above
            if not (lang.lower() == "mermaid" and last_was_diagram_image):
                add_code_block(doc, code_lines, lang=lang)
            last_was_diagram_image = False
            i += 1
            continue

        last_was_diagram_image = False

        # Markdown Table
        if stripped.startswith("|") and i + 1 < n and lines[i + 1].strip().startswith("|") and "---" in lines[i + 1]:
            table_lines = []
            while i < n and lines[i].strip().startswith("|"):
                table_lines.append(lines[i])
                i += 1
            add_markdown_table(doc, table_lines)
            continue

        # Headings
        hm = re.match(r"^(#{2,6})\s+(.*)$", stripped)
        if hm:
            level = len(hm.group(1))
            title = hm.group(2).strip()
            if any(stripped.startswith(prefix) for prefix in page_break_headings):
                doc.add_page_break()

            size_map = {2: 14, 3: 13, 4: 12.5, 5: 12, 6: 12}
            color_map = {
                2: RGBColor(30, 58, 138),
                3: RGBColor(15, 23, 42),
                4: RGBColor(15, 23, 42),
                5: RGBColor(30, 41, 59),
                6: RGBColor(30, 58, 138),
            }
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(12 if level == 2 else 8 if level == 3 else 6)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.keep_with_next = True
            add_inline_runs(p, title, base_size=size_map[level], base_bold=True, base_color=color_map[level])
            i += 1
            continue

        # Bullet / Numbered items
        bm = re.match(r"^(\s*)([-+]|\d+\.)\s+(.*)$", line)
        if bm:
            indent_spaces = len(bm.group(1))
            marker = bm.group(2)
            content = bm.group(3).strip()
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.left_indent = Inches(0.25 + (0.22 if indent_spaces >= 2 else 0))
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.5)
            p.paragraph_format.line_spacing = 1.22
            prefix = f"{marker} " if marker.endswith(".") else ("+ " if marker == "+" or indent_spaces >= 2 else "- ")
            add_inline_runs(p, prefix + content, base_size=12)
            i += 1
            continue

        # Regular paragraph
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.25
        add_inline_runs(p, stripped, base_size=12)
        i += 1

    doc.save(DOCX_PATH)
    size_kb = os.path.getsize(DOCX_PATH) / 1024
    print(f"✅ Generated DOCX successfully: {DOCX_PATH} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    convert()
