# Document parsing service
# Supports: PDF (PyMuPDF), DOCX (python-docx), Excel (openpyxl), Email


async def parse_document(file_path: str, file_type: str) -> dict:
    """Parse uploaded document and extract structured text."""
    raise NotImplementedError
