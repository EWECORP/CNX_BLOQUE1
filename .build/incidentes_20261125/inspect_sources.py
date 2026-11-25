from pathlib import Path
from docx import Document
import pdfplumber
import openpyxl

source = Path(r'H:\Mi unidad\DIARCO\ROADMAP\IMPLEMENTACION\Incidencias')
out = Path(r'C:\PROYECTOS\ETL\CNX_BLOQUE1\.build\incidentes_20261125')
out.mkdir(parents=True, exist_ok=True)
for path in sorted(source.iterdir(), key=lambda p: p.name):
    if path.suffix.lower() == '.docx':
        doc = Document(path)
        lines = [p.text for p in doc.paragraphs if p.text.strip()]
        for index, table in enumerate(doc.tables, 1):
            lines.append(f'[TABLA {index}]')
            lines.extend(' | '.join(c.text.replace('\n', ' / ') for c in row.cells) for row in table.rows)
        text = '\n'.join(lines)
        (out / (path.stem + '.txt')).write_text(text, encoding='utf-8')
        print(path.name, 'DOCX', len(text), 'chars', len(doc.tables), 'tables', len(doc.inline_shapes), 'inline_shapes')
    elif path.suffix.lower() == '.pdf':
        with pdfplumber.open(path) as pdf:
            pages = [page.extract_text() or '' for page in pdf.pages]
            images = sum(len(page.images) for page in pdf.pages)
        text = '\n\n[PAGE]\n\n'.join(pages)
        (out / (path.stem + '.txt')).write_text(text, encoding='utf-8')
        print(path.name, 'PDF', len(text), 'chars', len(pages), 'pages', images, 'images')
    elif path.suffix.lower() == '.xlsx':
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
        lines = []
        for ws in wb:
            nonempty = []
            for row in ws.iter_rows():
                vals = [c.value for c in row]
                if any(v is not None for v in vals):
                    nonempty.append((row[0].row, vals))
            lines.append(f'[SHEET] {ws.title} {ws.max_row} rows {ws.max_column} cols {len(nonempty)} nonempty rows')
            for rid, vals in nonempty:
                cells = [f'{openpyxl.utils.get_column_letter(i+1)}:{str(v)[:280]}' for i, v in enumerate(vals) if v is not None]
                lines.append(f'{rid} ' + ' | '.join(cells))
        text = '\n'.join(lines)
        (out / 'existing_tracker.txt').write_text(text, encoding='utf-8')
        print(path.name, 'XLSX', len(text), 'chars', len(wb.sheetnames), 'sheets')
