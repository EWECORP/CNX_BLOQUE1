from pathlib import Path
from zipfile import ZipFile
from PIL import Image, ImageOps, ImageDraw
import io
import pypdfium2 as pdfium

source = Path(r'H:\Mi unidad\DIARCO\ROADMAP\IMPLEMENTACION\Incidencias')
out = Path(r'C:\PROYECTOS\ETL\CNX_BLOQUE1\.build\incidentes_20261125\imagenes')
out.mkdir(parents=True, exist_ok=True)

for num in ('1.11', '1.12', '1.13'):
    path = next(source.glob(num + '*.pdf'))
    pdf = pdfium.PdfDocument(str(path))
    for idx, page in enumerate(pdf):
        image = page.render(scale=2).to_pil()
        dest = out / f'{num}_pag_{idx+1}.png'
        image.save(dest)
        print(dest.name, image.size)

path = next(source.glob('1.06*.docx'))
tiles = []
with ZipFile(path) as z:
    for member in sorted(x for x in z.namelist() if x.startswith('word/media/')):
        try:
            data = z.read(member)
            im = Image.open(io.BytesIO(data)).convert('RGB')
            im.save(out / ('1.06_' + Path(member).name + '.png'))
            tiles.append((Path(member).name, im))
            print(member, im.size)
        except Exception as e:
            print('SKIP', member, e)
if tiles:
    widths = 1500
    heights = [int(im.height * min(1, widths / im.width)) for _, im in tiles]
    canvas = Image.new('RGB', (widths, sum(heights) + len(tiles) * 46), 'white')
    draw = ImageDraw.Draw(canvas)
    y = 0
    for (name, im), h in zip(tiles, heights):
        draw.text((10, y + 8), name, fill='black')
        y += 40
        if im.width != widths:
            im = im.resize((widths, h))
        canvas.paste(im, (0, y))
        y += h + 6
    canvas.save(out / '1.06_contact.png')
