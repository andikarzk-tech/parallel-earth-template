"""Pengatur jalan: memilih mesin sesuai channel.json.
visual = "3d-smooth" / "3d-lowpoly" -> daily_3d.py (karakter 3D kepala besar)
visual = "cartoon"  -> daily_cartoon.py (karikatur kepala besar 2D)
lainnya            -> daily.py (format What If / ilustrasi + footage)
"""
import json
import os
import runpy
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
try:
    CH = json.load(open(os.path.join(ROOT, 'channel.json'), encoding='utf-8'))
except Exception:
    CH = {}

if CH.get('niche_mode') == 'custom' and CH.get('visual') in ('3d-smooth', '3d-lowpoly'):
    if (os.environ.get('MODE') or 'auto').lower() in ('compile',):
        print('Mode 3D tidak punya video kompilasi, dilewati.')
        sys.exit(0)
    sys.path.insert(0, ROOT)
    runpy.run_path(os.path.join(ROOT, 'daily_3d.py'), run_name='__main__')
elif CH.get('niche_mode') == 'custom' and CH.get('visual', 'cartoon') == 'cartoon':
    if (os.environ.get('MODE') or 'auto').lower() in ('compile',):
        print('Mode karikatur tidak punya video kompilasi, dilewati.')
        sys.exit(0)
    runpy.run_path(os.path.join(ROOT, 'daily_cartoon.py'), run_name='__main__')
else:
    runpy.run_path(os.path.join(ROOT, 'daily.py'), run_name='__main__')
