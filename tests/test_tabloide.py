import json
import tempfile
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile
from tabloide import COUNT, make_product, money, format_money, read_ods, read_csv, render, validate_ean, validity, data_uri

ROOT = Path(__file__).resolve().parents[1]


def write_ods(path, count=15, bad=False):
    ns = 'xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"'
    def cell(value=""):
        return f'<table:table-cell><text:p>{value}</text:p></table:table-cell>'
    def row(vals):
        return "<table:table-row>"+''.join(cell(v) for v in vals)+"</table:table-row>"
    rows = row(["","Descrição","de","por","EAN"])+row(["","ESPECIAL DE 28/12 A 31/12","",""])
    for i in range(count):
        rows += row(["", f"Produto {i}", "R$ 10,00", "" if bad and i==5 else "R$ 9,00", "7891000100103"])
    rows += row(["","","de","por"])
    with ZipFile(path, "w") as z:
        z.writestr("content.xml",f'<office:document-content {ns}><office:body><office:spreadsheet><table:table>{rows}</table:table></office:spreadsheet></office:body></office:document-content>')


class TestTabloide(unittest.TestCase):
    def test_money(self):
        self.assertEqual(money("R$ 1.234,56"),123456)
        self.assertEqual(format_money(123456),"1.234,56")
        self.assertEqual(money("21.41"),2141)
        for value in ("", "1,234", "-1", "0.00", "R$ 1.2,3"):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    money(value)

    def test_ean_optional_and_checksum(self):
        self.assertEqual(validate_ean(""),"")
        self.assertEqual(validate_ean("7891000100103"),"7891000100103")
        self.assertEqual(validate_ean("00000000"),"00000000")
        with self.assertRaises(ValueError):
            validate_ean("7891000100104")

    def test_promo_greater_than_old(self):
        with self.assertRaises(ValueError):
            make_product("x","3","5")

    def test_ods_exact_15(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"test.ods"
            write_ods(p)
            heading, rows=read_ods(p)
            self.assertEqual(len(rows),COUNT)
            self.assertEqual(rows[0].promo_cents,900)
            self.assertEqual(rows[0].ean,"7891000100103")
            self.assertEqual(validity(heading,{"validity_year":2026})[:2][0].isoformat(),"2026-12-28")

    def test_ods_reject_14_16_and_invalid_price(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"test.ods"
            for n in (14,16):
                write_ods(p,n)
                with self.assertRaises(ValueError):
                    read_ods(p)
            write_ods(p,bad=True)
            with self.assertRaises(ValueError):
                read_ods(p)

    def test_optional_ean_and_grid(self):
        caption, rows=read_csv(ROOT/"examples/demo.csv")
        self.assertEqual(len(rows),15)
        self.assertFalse(any(p.ean for p in rows))
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/"preview.html"
            report=render(ROOT/"examples/demo.csv", ROOT/"examples/demo.json", out)
            self.assertEqual((report["rows"],report["columns"],report["count"]),(3,5,15))
            self.assertEqual(report["pending_count"],15)
            self.assertEqual(report["ean_count"],0)
            self.assertFalse(report["commercial_publication_allowed"])
            self.assertEqual(out.read_text().count('class="product"'),15)
            self.assertTrue(out.with_suffix(".svg").is_file())
            ET.parse(out.with_suffix(".svg"))
            self.assertEqual(json.loads(out.with_suffix(".audit.json").read_text())["count"],15)

    def test_invalid_asset_path(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError):
                data_uri(Path(d),"../fake.png")

    def test_validity_requires_year(self):
        with self.assertRaises(ValueError):
            validity("Campanha 28/12 a 31/12",{})

if __name__ == "__main__":
    unittest.main()
