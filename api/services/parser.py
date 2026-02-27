import asyncio
from pathlib import Path


def parse_pdf(file_path: str) -> dict:
    """Extract text per page from a PDF using PyMuPDF."""
    import pymupdf

    pages = []
    doc = pymupdf.open(file_path)
    for i, page in enumerate(doc):
        text = page.get_text()
        if text.strip():
            pages.append({"page_num": i + 1, "text": text.strip()})
    doc.close()

    raw_text = "\n\n".join(p["text"] for p in pages)
    return {"pages": pages, "raw_text": raw_text}


def parse_docx(file_path: str) -> dict:
    """Extract text from a DOCX file using python-docx."""
    from docx import Document

    doc = Document(file_path)
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]

    # Group into pseudo-pages (~3000 chars each for consistency)
    pages = []
    current_text = ""
    page_num = 1
    for para in paragraphs:
        current_text += para + "\n"
        if len(current_text) > 3000:
            pages.append({"page_num": page_num, "text": current_text.strip()})
            current_text = ""
            page_num += 1
    if current_text.strip():
        pages.append({"page_num": page_num, "text": current_text.strip()})

    raw_text = "\n\n".join(p["text"] for p in pages)
    return {"pages": pages, "raw_text": raw_text}


def parse_excel(file_path: str) -> dict:
    """Extract data from an Excel file using openpyxl."""
    from openpyxl import load_workbook

    wb = load_workbook(file_path, data_only=True)
    pages = []

    for sheet_num, sheet_name in enumerate(wb.sheetnames, 1):
        ws = wb[sheet_name]
        rows = []
        for row in ws.iter_rows(values_only=True):
            cell_values = [str(c) if c is not None else "" for c in row]
            line = " | ".join(cell_values)
            if line.replace("|", "").strip():
                rows.append(line)
        if rows:
            text = f"Sheet: {sheet_name}\n" + "\n".join(rows)
            pages.append({"page_num": sheet_num, "text": text})

    raw_text = "\n\n".join(p["text"] for p in pages)
    return {"pages": pages, "raw_text": raw_text}


PARSERS = {
    ".pdf": parse_pdf,
    ".docx": parse_docx,
    ".xlsx": parse_excel,
    ".xls": parse_excel,
}


async def parse_document(file_path: str) -> dict:
    """Parse an uploaded document. Returns {pages, raw_text}."""
    ext = Path(file_path).suffix.lower()
    parser = PARSERS.get(ext)
    if not parser:
        raise ValueError(f"Unsupported file type: {ext}")

    # Run sync parsers in a thread to avoid blocking
    result = await asyncio.to_thread(parser, file_path)
    return result
