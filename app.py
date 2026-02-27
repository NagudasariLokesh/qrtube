import os
import io
import re
import base64
from flask import Flask, render_template, request, jsonify, send_file
import qrcode
import qrcode.image.svg
from PIL import Image

app = Flask(__name__)

YOUTUBE_PATTERNS = [
    r'^(https?://)?(www\.)?(youtube\.com/watch\?v=)[a-zA-Z0-9_-]{11}',
    r'^(https?://)?(www\.)?(youtu\.be/)[a-zA-Z0-9_-]{11}',
    r'^(https?://)?(www\.)?(youtube\.com/shorts/)[a-zA-Z0-9_-]{11}',
    r'^(https?://)?(www\.)?(youtube\.com/live/)[a-zA-Z0-9_-]{11}',
    r'^(https?://)?(m\.)?(youtube\.com/watch\?v=)[a-zA-Z0-9_-]{11}',
    r'^(https?://)?(www\.)?(youtube\.com/embed/)[a-zA-Z0-9_-]{11}',
]

def validate_youtube_url(url: str) -> bool:
    url = url.strip()
    for pattern in YOUTUBE_PATTERNS:
        if re.match(pattern, url):
            return True
    return False

def normalize_url(url: str) -> str:
    url = url.strip()
    if not url.startswith('http'):
        url = 'https://' + url
    return url

def generate_svg_qr(url: str) -> str:
    factory = qrcode.image.svg.SvgPathImage
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(image_factory=factory, fill_color="black", back_color="white")
    svg_buffer = io.BytesIO()
    img.save(svg_buffer)
    svg_str = svg_buffer.getvalue().decode('utf-8')
    return svg_str

def generate_png_qr(url: str) -> str:
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=12,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0f0f0f", back_color="white")
    png_buffer = io.BytesIO()
    img.save(png_buffer, format='PNG')
    png_b64 = base64.b64encode(png_buffer.getvalue()).decode('utf-8')
    return png_b64

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/generate', methods=['POST'])
def generate():
    data = request.get_json()
    if not data or 'url' not in data:
        return jsonify({'success': False, 'error': 'No URL provided.'}), 400

    raw_url = data.get('url', '').strip()
    if not raw_url:
        return jsonify({'success': False, 'error': 'URL cannot be empty.'}), 400

    url = normalize_url(raw_url)

    if not validate_youtube_url(url):
        return jsonify({
            'success': False,
            'error': 'Invalid YouTube URL. Please enter a valid YouTube video, short, or live link.'
        }), 400

    try:
        svg_str = generate_svg_qr(url)
        png_b64 = generate_png_qr(url)
        return jsonify({
            'success': True,
            'svg': svg_str,
            'png_base64': png_b64,
            'url': url
        })
    except Exception as e:
        return jsonify({'success': False, 'error': f'QR generation failed: {str(e)}'}), 500

@app.route('/download/svg', methods=['POST'])
def download_svg():
    data = request.get_json()
    if not data or 'url' not in data:
        return jsonify({'error': 'No URL'}), 400
    url = normalize_url(data['url'])
    if not validate_youtube_url(url):
        return jsonify({'error': 'Invalid URL'}), 400
    svg_str = generate_svg_qr(url)
    buffer = io.BytesIO(svg_str.encode('utf-8'))
    buffer.seek(0)
    return send_file(
        buffer,
        mimetype='image/svg+xml',
        as_attachment=True,
        download_name='QR-Tube-code.svg'
    )

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=False)
