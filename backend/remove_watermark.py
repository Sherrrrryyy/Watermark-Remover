# Simple OpenCV inpainting approach.
# Usage: python3 remove_watermark.py input_path output_path

import sys
import cv2
import numpy as np

in_path = sys.argv[1]
out_path = sys.argv[2]

img = cv2.imread(in_path)
if img is None:
    print('Cannot read input');
    sys.exit(1)

hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

# Heuristic: try to detect bright white or near-white watermark regions
lower_white = np.array([0,0,200])
upper_white = np.array([180,50,255])
mask1 = cv2.inRange(hsv, lower_white, upper_white)

# Also detect dark watermark (black-ish)
lower_black = np.array([0,0,0])
upper_black = np.array([180,255,40])
mask2 = cv2.inRange(hsv, lower_black, upper_black)

# Combine and do morphological clean up
mask = cv2.bitwise_or(mask1, mask2)
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7,7))
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
mask = cv2.medianBlur(mask, 5)

# If mask empty, fallback to edge-based detection
if cv2.countNonZero(mask) < 50:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 100, 200)
    mask = cv2.dilate(edges, kernel, iterations=2)

# Inpaint
inpainted = cv2.inpaint(img, mask, inpaintRadius=3, flags=cv2.INPAINT_TELEA)
cv2.imwrite(out_path, inpainted)
print('DONE')