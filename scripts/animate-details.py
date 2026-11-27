"""Build the Details slideshow from actual renderer screenshots (requires Pillow)."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'assets' / 'details'
frames = [Image.open(root / f'{name}.png').convert('RGB')
          for name in ('dark', 'light', 'png-menu')]
frames[0].save(root / 'preview.gif', save_all=True, append_images=frames[1:],
               duration=[2600, 2600, 3000], loop=0, optimize=False, disposal=2)
with Image.open(root / 'preview.gif') as animation:
    assert animation.n_frames == 3
    assert animation.size == (1060, 800)
print('Created three-frame looping Details GIF.')
