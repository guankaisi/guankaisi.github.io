"""Recount the two pelican film specifications.

Place pelican.js and pelican-h3.txt beside this script.
Run python3 pelican-counts.py with tiktoken installed.
To verify the H3 prompt counts, install tokenizers too and pass the path to
MiniMax-H3/tokenizer/tokenizer.json as the first argument.
"""
from pathlib import Path
import hashlib
import sys
import tiktoken

here = Path(__file__).resolve().parent
def read(name, digest):
    raw = (here / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        print("Warning: this differs from the file used in the experiment:", name)
    return raw.decode("utf-8")

program = read("pelican.js", "8c267c130671f1d50f25c9c4a61b96abaf6df7d3b93cf949afbf66e966441b56")
prompts = read("pelican-h3.txt", "8af8b813ea0019d731ea1f41319eaedd78fdd857e055d1edb254deb3ed68d0a8")
first, second = (p.strip() for p in prompts.split("\n---\n"))
encoder = tiktoken.get_encoding("o200k_base")
lengths = [len(encoder.encode(s)) for s in (program, first, second)]
print("o200k_base | scene, first prompt, second prompt:", lengths)
print("o200k_base | prompts together:", sum(lengths[1:]))

# Recorded usage for the three scene-writing responses. Cached input is a subset.
calls = [
    (202163, 201856, 4292),  # bird, bicycle and rig
    (208402, 208128, 3545),  # coast, lighting and animation
    (221498, 221312, 1317),  # geometry and motion revisions
]
input_ids, cached, output_ids = map(sum, zip(*calls))
print("GPT-6 | input, cached, uncached, output, total:",
      input_ids, cached, input_ids - cached, output_ids, input_ids + output_ids)

# H3 | The strings supplied to t2va and fl2va exclude the file separator.
if len(sys.argv) > 1:
    from tokenizers import Tokenizer
    tokenizer = Tokenizer.from_file(sys.argv[1])
    def encode(s):
        return len(tokenizer.encode(s, add_special_tokens=False).ids)
    a, b, label = map(encode, (first, second, "<Picture 1>: "))
    print("H3 | prompt and label counts retokenized")
else:
    a, b, label = 366, 367, 6
    print("H3 | using saved counts from the native tokenizer")

# Two completed 10 s requests. First seed 63491. Continuation seed 63492.
# SGLang 0.5.22, H3 base pipeline, time_request.py and resolved_plan.py.
width, height, fps, steps = 1344, 768, 24, 50
requested = 10 * fps
frames = requested + (5 - requested) % 17
temporal = ((frames - 5) // 17) * 5 + 2
stride = 16 * 2  # VAE spatial compression times DiT patch size
visual = temporal * (width // stride) * (height // stride)
# The second prompt uses a prepared full-frame reference at the target size.
# Qwen vision patches are 16 px with 2x2 merging. Include both vision delimiters.
image = (width // 16) * (height // 16) // (2 * 2)
condition = label + 2 + image
print("H3 | first, second, total raw prompt tokens:", a, b, a + b)
print("H3 | reference label, delimiters, merged image tokens:", label, 2, image)
print("H3 | conditioning sequence lengths:", a, b + condition, "total", a + b + condition)
print("H3 | aligned frames and temporal grid per clip:", frames, temporal)
print("H3 | visual positions per clip and across both:", visual, 2 * visual)
# The H3 runner also appends a 1-slice reference grid to the second
# denoiser input. The Qwen image tokens above belong to a separate encoder.
keyframe = (width // stride) * (height // stride)
rows = [visual, visual + keyframe]
print("H3 | visual rows entering denoising:", rows, "total", sum(rows))
print("H3 | rows x steps for one branch:", sum(rows) * steps)

# Text-only edit examples. These are fully specified pairs of strings, not
# API usage. Preserve the original indentation, with no newline after the line.
material = next(line for line in program.splitlines() if "0x0d9796" in line)
for color, reply in (("blue", "0x245bff"), ("red", "0xdf493d"), ("yellow", "0xf3b622")):
    instruction = f"Make the bicycle {color}. Return only the replacement hex color.\n"
    out = len(encoder.encode(reply))
    for scope, context in (("one line", material), ("full file", program)):
        # Encode the joined input once. Adjacent tokens can merge at the boundary.
        inp = len(encoder.encode(instruction + context))
        print(f"{color} | {scope} | o200k_base: {inp} in + {out} out = {inp + out}")
    print(f"{color} | manual edit: 0 text tokens | H3 full rerun: {sum(rows)} visual positions")

audio = round(frames / fps * 40) * 2
print("H3 | audio positions per clip and across both:", audio, 2 * audio)
# The two model inputs have different feature dimensions.
assert [(r, 24 * 2 * 2) for r in rows] == [(72576, 96), (73584, 96)]
assert (audio, 32) == (810, 32)
# Three earlier first-clip requests failed before delivery. One of them
# completed the denoising loop and failed at the video decoder.
print("H3 | raw prompt tokens submitted, including setup failures:", a * 4 + b)
print("H3 | row-steps in complete loops, including discarded run:", (sum(rows) + visual) * steps)
# No conversion between video positions and language-model tokens or billing.
