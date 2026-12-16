from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import refresh


class TestNovaScotiaExport(unittest.TestCase):
    def test_publisher_count(self):
        self.assertEqual(refresh.expected_rows(b'[{"count":"523822"}]'), 523822)
        for bad in (b'[]', b'[{"count":"1,000"}]', b'[{"count":0}]'):
            with self.assertRaises(ValueError):
                refresh.expected_rows(bad)

    def test_short_export_does_not_publish(self):
        raw = b'StructureID,StructureName,Longitude,Latitude\nANN001,One,-64,45\n'
        with self.assertRaisesRegex(ValueError, "Expected 2"):
            refresh.registry_rows(raw, 2)
        self.assertEqual(refresh.registry_rows(raw, 1)[0]['StructureID'], "ANN001")
