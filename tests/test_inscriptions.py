import unittest
from scripts.inscriptions import collect


class ReadingTests(unittest.TestCase):
    def test_mapped_only(self):
        rows = [{"Atlas_Number": key, "MarkerText": text}
                for key, text in [('a', 'Text. ' * 20), ('b', 'marker pending'), ('c', 'Other. ' * 20)]]
        self.assertEqual(collect(rows, {'a','b'}), {'a': ('Text. ' * 20).strip()})

    def test_conflicting_text(self):
        with self.assertRaises(ValueError):
            collect([{"Atlas_Number": 'a', "MarkerText": t * 100} for t in 'ab'], {'a'})
