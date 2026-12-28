"""Generate the per-model connect guides (guides/connect-*-iphone.html) and the hub page.
Facts live in M below, read from the sources listed per model on 7 Dec 2026. Edit M, run: python3 tools/gen_model_guides.py"""
import html, json, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'guides') + '/'
DATE, DATE_H = '2026-12-07', '7 December 2026'
STORE = 'https://apps.apple.com/app/id6843278377'
E = html.escape

# kind: 'b' = Bluetooth MIDI built in, 'a' = Bluetooth audio only, 'n' = no Bluetooth, 'x' = adapter gives Bluetooth MIDI
M = [
 dict(slug='roland-fp-10', brand='Roland', model='FP-10', bt='b', btnote='Bluetooth MIDI is built in (Roland notes it may be missing in some countries). No Bluetooth audio listed.',
      port='USB COMPUTER port (USB Type B)', usb='MIDI', apps='Roland Piano App (its rhythm function is not available on the FP-10)',
      src=[('Roland FP-10 specifications', 'https://www.roland.com/global/products/fp-10/specifications/')], also='roland-piano-app-and-plink.html'),
 dict(slug='roland-fp-60x', brand='Roland', model='FP-60X', bt='b', btnote='It has Bluetooth audio and Bluetooth MIDI built in.',
      port='USB Computer port (USB B type, USB MIDI and audio)', usb='MIDI and audio', apps='Roland Piano App, Piano Designer',
      src=[('Roland FP-60X product page and specifications', 'https://www.roland.com/global/products/fp-60x/')], also='roland-piano-app-and-plink.html'),
 dict(slug='roland-fp-90x', brand='Roland', model='FP-90X', bt='b', btnote='It has Bluetooth audio and Bluetooth MIDI built in. It also has 5-pin MIDI In/Out.',
      port='USB Computer port (USB B type, USB MIDI and audio)', usb='MIDI and audio', apps='Roland Piano App, Piano Designer',
      src=[('Roland FP-90X specifications', 'https://www.roland.com/nz/products/fp-90x/specifications/')], also='roland-piano-app-and-plink.html'),
 dict(slug='roland-rp107', brand='Roland', model='RP107', bt='b', btnote='It has Bluetooth audio (A2DP) and Bluetooth MIDI (MIDI over Bluetooth Low Energy) built in.',
      port='USB Computer port (USB B type)', usb='MIDI', apps='Roland Piano App',
      src=[('Roland RP107 specifications', 'https://www.roland.com/nz/products/rp107/specifications/')], also='roland-piano-app-and-plink.html'),
 dict(slug='roland-go-piano88', pname='USB Computer', brand='Roland', model='GO:PIANO88', bt='b', btnote='Both versions have Bluetooth audio and Bluetooth MIDI: the GO-88P (Bluetooth 4.0) and the newer GO-88PX (Bluetooth 5.0).',
      port='GO-88P: USB COMPUTER port (USB Type B). GO-88PX: USB Computer port (USB Type-C, class compliant for audio and MIDI)', usb='MIDI (GO-88PX: MIDI and audio)', apps='Roland Piano App (named for the GO-88PX)',
      usbc=True, src=[('Roland GO:PIANO88 (GO-88P)', 'https://www.roland.com/global/products/gopiano_go-88p/'), ('Roland GO:PIANO88 (GO-88PX)', 'https://www.roland.com/uk/products/gopiano_go-88px/')], also='roland-piano-app-and-plink.html'),
 dict(slug='yamaha-p-45', brand='Yamaha', model='P-45', bt='n', btnote='No Bluetooth is listed. No 5-pin MIDI either: the USB port is the only MIDI connection.',
      port='USB TO HOST', usb='MIDI', apps='Yamaha lists compatible apps on the model’s Apps page',
      src=[('Yamaha P-45 specifications', 'https://usa.yamaha.com/products/musical_instruments/pianos/p_series/p-45/specs.html')], also='yamaha-smart-pianist-and-plink.html'),
 dict(slug='yamaha-p-125', brand='Yamaha', model='P-125', bt='n', btnote='No Bluetooth is listed. Yamaha’s own instructions for iPhone use the USB TO HOST port with a cable.',
      port='USB TO HOST', usb='MIDI', apps='Smart Pianist (version 2.0 supports the P-125)',
      src=[('Yamaha P-125 specifications', 'https://usa.yamaha.com/products/musical_instruments/pianos/p_series/p-125/specs.html'), ('Yamaha P-125 Smart Pianist page', 'https://europe.yamaha.com/en/musical-instruments/pianos/products/p-series/p-125/smart-pianist.html')], also='yamaha-smart-pianist-and-plink.html', udbt=True),
 dict(slug='yamaha-p-145', brand='Yamaha', model='P-145 and P-145BT', bt='a', btnote='P-145: no Bluetooth. P-145BT: Bluetooth audio only (varies by area). Neither has Bluetooth MIDI built in; Yamaha lists the UD-BT01 wireless MIDI adapter for both (varies by area).',
      port='USB TO HOST (also works as a USB audio interface)', usb='MIDI and audio', apps='Smart Pianist (by cable, or wirelessly with the UD-BT01 on iOS); Rec’n’Share needs a cable',
      src=[('Yamaha P-145 specifications', 'https://hu.yamaha.com/hu/products/musical_instruments/pianos/p_series/p-145/specs.html'), ('Yamaha P-145BT specifications', 'https://uk.yamaha.com/en/musical-instruments/pianos/products/p-series/p-145bt/specs.html'), ('Yamaha P-145BT product page', 'https://usa.yamaha.com/products/musical_instruments/pianos/p_series/p-145bt/')], also='yamaha-smart-pianist-and-plink.html', udbt=True),
 dict(slug='yamaha-p-225', brand='Yamaha', model='P-225', bt='a', btnote='Bluetooth audio only (varies by area): it plays music from your phone through the piano’s speakers but does not send MIDI.',
      port='USB TO HOST (also works as a USB audio interface)', usb='MIDI and audio', apps='Smart Pianist (by cable, or wirelessly with the UD-BT01 on iOS); Rec’n’Share needs a cable',
      src=[('Yamaha P-225 specifications (P-series table)', 'https://hu.yamaha.com/hu/products/musical_instruments/pianos/p_series/p-145/specs.html'), ('Yamaha P-225 product page', 'https://uk.yamaha.com/en/musical-instruments/pianos/products/p-series/p-225/')], also='yamaha-smart-pianist-and-plink.html', udbt=True),
 dict(slug='yamaha-p-515', brand='Yamaha', model='P-515', bt='a', btnote='Bluetooth audio only. MIDI goes over USB TO HOST or the 5-pin MIDI In/Out.',
      port='USB TO HOST (USB TO DEVICE is for a flash drive)', usb='MIDI', apps='Smart Pianist',
      src=[('Yamaha P-515 specifications', 'https://usa.yamaha.com/products/musical_instruments/pianos/p_series/p-515/specs.html')], also='yamaha-smart-pianist-and-plink.html'),
 dict(slug='yamaha-ydp-145', brand='Yamaha', model='Arius YDP-145', bt='n', btnote='No Bluetooth is listed in the retailer specs we read. Its successor, the YDP-146, adds Bluetooth (check your own model’s label).',
      port='USB TO HOST', usb='MIDI', apps='Smart Pianist (per retailer listing)',
      src=[('Guitar Center YDP-145 listing (retailer)', 'https://guitarcenter.com/Yamaha/Arius-YDP-145-Traditional-Console-Digital-Piano-with-Bench.gc'), ('Yamaha YDP-146 specifications', 'https://europe.yamaha.com/en/musical-instruments/pianos/products/arius/ydp-146/specs.html')], also='yamaha-smart-pianist-and-plink.html'),
 dict(slug='yamaha-dgx-670', brand='Yamaha', model='DGX-670', bt='a', btnote='Bluetooth audio receiver only: no Bluetooth MIDI and no 5-pin MIDI. MIDI goes over USB-TO-HOST.',
      port='USB-TO-HOST (USB-TO-DEVICE is for a flash drive)', usb='MIDI', apps='Chord Tracker',
      src=[('Yamaha DGX-670 flyer', 'https://fr.yamaha.com/files/download/brochure/4/1473394/YAM_DGX-670_Flyer_en.pdf')], also='yamaha-smart-pianist-and-plink.html'),
 dict(slug='kawai-es120', brand='Kawai', model='ES120', bt='b', btnote='It has Bluetooth MIDI and Bluetooth audio built in.',
      port='USB to Host (USB MIDI)', usb='MIDI', apps='Kawai PianoRemote, PiaBookPlayer',
      src=[('Kawai ES120 brochure', 'https://kawaius.com/wp-content/uploads/2022/08/ES120_brochure_EN_20220830wip.pdf'), ('MusicRadar ES120 review', 'https://www.musicradar.com/music-tech/keyboards-pianos/kawai-es120-review')], also='kawai-pianoremote-and-plink.html'),
 dict(slug='kawai-es920', brand='Kawai', model='ES920', bt='b', btnote='It has Bluetooth MIDI and Bluetooth audio (with aptX) built in.',
      port='USB to Host (USB to Device is for MP3 and WAV files)', usb='MIDI', apps='Kawai PianoRemote',
      src=[('Thomann ES920 listing (retailer)', 'https://www.thomann.de/ie/kawai_es_920_b.htm')], also='kawai-pianoremote-and-plink.html'),
 dict(slug='kawai-kdp120', brand='Kawai', model='KDP120', bt='b', btnote='Bluetooth MIDI is built in. Bluetooth audio is not listed.',
      port='USB to Host (USB MIDI)', usb='MIDI', apps='Kawai PianoRemote, PiaBookPlayer',
      src=[('Kawai KDP120 leaflet', 'https://www.maene.be/media/akeneo_connector/media_files/K/D/KDP120_Leaflet_EN_300dpi_44d2.pdf'), ('Kraft Music KDP120 listing', 'https://www.kraftmusic.com/kawai-kdp120-digital-piano-black.html')], also='kawai-pianoremote-and-plink.html'),
 dict(slug='casio-px-s1100', brand='Casio', model='Privia PX-S1100', bt='x', btnote='Bluetooth audio and MIDI come from Casio’s WU-BT10 adapter, which plugs into the USB Type A port. Casio’s US page lists the WU-BT10 as included; elsewhere it may be sold separately.',
      port='USB Type B (the Type A port is for the WU-BT10 or a flash drive)', usb='MIDI', apps='CASIO MUSIC SPACE',
      src=[('Casio PX-S1100 specifications', 'https://www.casio.com/intl/electronic-musical-instruments/product.PX-S1100BK/spec/'), ('Casio PX-S1100 (US)', 'https://www.casio.com/us/electronic-musical-instruments/product.PX-S1100BK/'), ('Casio Music Space connection guide', 'https://web.casio.com/app/en/music_space/support/connect.html')], also='connect-casio-piano-iphone-midi.html'),
 dict(slug='casio-cdp-s110', pname='USB Type B', brand='Casio', model='CDP-S110', bt='n', btnote='No Bluetooth, and the WU-BT10 adapter does not support it. Use a USB cable.',
      port='USB port, Type B', usb='MIDI', apps='CASIO MUSIC SPACE',
      src=[('Casio CDP-S110 product page', 'https://www.casio.com/intl/electronic-musical-instruments/product.CDP-S110WE/'), ('Casio WU-BT10 supported models', 'https://www.casio.com/intl/electronic-musical-instruments/options/product.WU-BT10/'), ('Casio Music Space connection guide', 'https://web.casio.com/app/en/music_space/support/connect.html')], also='connect-casio-piano-iphone-midi.html'),
 dict(slug='korg-b2', brand='Korg', model='B2', bt='n', btnote='No Bluetooth is listed. The USB port carries MIDI and audio.',
      port='USB Type B (USB MIDI and audio)', usb='MIDI and audio', apps='KORG Module and KORG Gadget 2 Le (bundled software)',
      src=[('Korg B2 product page', 'https://www.korg.com/us/products/digitalpianos/b2/index.php')], also=None),
 dict(slug='alesis-recital-pro', pname='USB-MIDI', brand='Alesis', model='Recital Pro', bt='n', btnote='No Bluetooth is listed. The Recital Pro MKII adds USB audio on the same Type-B port.',
      port='USB-MIDI output (Type-B on the MKII, MIDI and audio)', usb='MIDI', apps='None of its own; bundles Skoove and Melodics lesson trials',
      src=[('Alesis Recital Pro', 'https://alesis.com/products/view/recital-pro'), ('Alesis Recital Pro MKII', 'https://www.alesis.com/products/view/recital-pro-mkii.html')], also=None),
]
def pn(m):
    x = m.get('pname') or m['port'].split(' (')[0]
    return x[:-5] if x.endswith(' port') else x
BTWORD = {'b': 'Yes, built in', 'a': 'No (Bluetooth audio only)', 'n': 'No', 'x': 'With the WU-BT10 adapter'}

def short(m):
    n = f"{m['brand']} {m['model']}"
    if m['bt'] == 'b':
        return f"connect it with a USB cable for the steadiest link, or over Bluetooth MIDI, which you connect <b>inside the app</b>, not in iOS Settings. {E(m['btnote'])}"
    if m['bt'] == 'a':
        return f"use a USB cable from the {E(pn(m))} port. {'The P-145 has no Bluetooth, and the P-145BT' if 'P-145BT' in n else 'The ' + E(n)}’s Bluetooth is for audio, so it plays your phone’s music through the piano but sends no MIDI to apps.{' For wireless MIDI on iPhone, Yamaha sells the UD-BT01 adapter.' if m.get('udbt') or m['brand']=='Yamaha' else ''}"
    if m['bt'] == 'x':
        return f"use a USB cable from the Type B port, or plug Casio’s WU-BT10 adapter into the Type A port for Bluetooth MIDI and connect it inside the app."
    return f"use a USB cable from the {E(pn(m))} port. iPhones and iPads read USB MIDI without drivers. {E(m['btnote'])}"

def page(m):
    name = f"{m['brand']} {m['model']}"; url = f"https://plinkpiano.com/guides/connect-{m['slug']}-iphone.html"
    title = f"How to connect a {name} to an iPhone or iPad"
    desc = f"The {name} " + ('have ' if ' and ' in name else 'has ') + {'b': 'Bluetooth MIDI built in', 'a': 'Bluetooth audio but no Bluetooth MIDI', 'n': 'no Bluetooth', 'x': 'Bluetooth MIDI through the WU-BT10 adapter'}[m['bt']] + f". MIDI goes over the {pn(m)} port. The cable to buy, wireless options, and how to log practice automatically."
    usbc = m.get('usbc')
    cable = (f"<li>Find the <b>{E(pn(m))}</b> port{' (on the GO-88PX it is USB-C)' if usbc else ''}. It is the port for a computer, not the flash-drive port.</li>"
             "<li>iPhone 15 or later, or an iPad with USB-C: a USB-C to USB-B cable" + (" (GO-88PX: a USB-C to USB-C data cable)" if usbc else "") + ".</li>"
             "<li>iPhone or iPad with Lightning: Apple’s Lightning to USB Camera Adapter (or the USB 3 version) plus a USB A-to-B cable.</li>"
             "<li>Open your app. The piano shows up as a MIDI device; there is nothing to pair. Use a data cable, not a charge-only one.</li>")
    if m['bt'] == 'b':
        bt = ("<h2>Over Bluetooth MIDI</h2><ol>"
              "<li>Make sure the piano’s Bluetooth is on (see the owner’s manual for the button or menu on your model).</li>"
              "<li>Open the app you want to use and connect the piano from its MIDI or Bluetooth settings. Do <b>not</b> pair it in the iPhone’s Settings app: that pairing is for audio.</li>"
              "<li>Bluetooth MIDI links to one phone or tablet at a time. Apps on that device can share it (we tested the Roland Piano App and Plink together on a Roland FP-30X); a second device needs the USB cable.</li></ol>")
    elif m['bt'] == 'x':
        bt = ("<h2>Over Bluetooth with the WU-BT10</h2><ol>"
              "<li>Plug the WU-BT10 into the piano’s USB Type A port.</li>"
              "<li>Connect from inside the app, not in the iPhone’s Settings app.</li>"
              "<li>The adapter links to one phone or tablet at a time.</li></ol>")
    elif m['bt'] == 'a' or m['brand'] == 'Yamaha':
        bt = ("<h2>Can I go wireless?</h2><p>" + E(m['btnote']) + " " +
              ("Yamaha’s UD-BT01 wireless MIDI adapter plugs into USB TO HOST and works with iOS devices; Yamaha lists it as an accessory for this model (availability varies by area)." if m.get('udbt') else
               "Yamaha’s UD-BT01 adapter adds Bluetooth MIDI to instruments with a USB TO HOST terminal for iOS; check Yamaha’s compatibility list for your model first.") + "</p>")
    else:
        bt = "<h2>Can I go wireless?</h2><p>" + E(m['btnote']) + " The cable is also the most reliable option for apps that listen to every note.</p>"
    rows = (f"<tr><th scope=\"row\">Bluetooth MIDI</th><td>{E(BTWORD[m['bt']])}</td></tr>"
            f"<tr><th scope=\"row\">USB port for a phone or computer</th><td>{E(m['port'])}</td></tr>"
            f"<tr><th scope=\"row\">Over USB</th><td>{E(m['usb'])}</td></tr>"
            f"<tr><th scope=\"row\">Maker’s app</th><td>{E(m['apps'])}</td></tr>")
    srcs = ', '.join(f'<a href="{E(u)}">{E(t)}</a>' for t, u in m['src'])
    see = ['<a href="piano-bluetooth-midi-wont-connect.html">Bluetooth MIDI won&#39;t connect? A checklist</a>', '<a href="connect-digital-piano-iphone-by-model.html">All model guides</a>']
    if m['also']: see.insert(0, {'roland-piano-app-and-plink.html': '<a href="roland-piano-app-and-plink.html">Roland Piano App vs Plink</a>',
                                  'yamaha-smart-pianist-and-plink.html': '<a href="yamaha-smart-pianist-and-plink.html">Yamaha Smart Pianist vs Plink</a>',
                                  'kawai-pianoremote-and-plink.html': '<a href="kawai-pianoremote-and-plink.html">Kawai PianoRemote vs Plink</a>',
                                  'connect-casio-piano-iphone-midi.html': '<a href="connect-casio-piano-iphone-midi.html">How to connect any Casio piano</a>'}[m['also']])
    plink_note = ("" if m['bt'] in 'bx' else " Plink needs MIDI, so on this piano use the cable" + (" or the UD-BT01." if m['brand'] == 'Yamaha' else "."))
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": title, "description": desc, "datePublished": DATE, "dateModified": DATE,
          "mainEntityOfPage": url, "about": {"@type": "Product", "name": name, "brand": {"@type": "Brand", "name": m['brand']}},
          "publisher": {"@type": "Organization", "@id": "https://plinkpiano.com/#organization", "name": "Plink Piano", "url": "https://plinkpiano.com/",
                        "sameAs": ["https://www.instagram.com/plinkpiano", "https://www.tiktok.com/@plinkpiano", "https://www.youtube.com/@plinkpiano"]}}
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="apple-itunes-app" content="app-id=6843278377">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://plinkpiano.com/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.png">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@800;900&family=Inter+Tight:wght@400;500;600&display=swap">
<link rel="stylesheet" href="../style.css">
<script type="application/ld+json">
{json.dumps(ld, indent=2, ensure_ascii=False)}
</script>
</head>
<body>
<div class="wrap">
<header class="top">
  <a class="brand" href=".././"><img src="../icon-256.png" alt="">Plink</a>
  <nav><a href="../learn/">Learn</a><a href="../guides/">Guides</a><a href="../privacy.html">Privacy</a><a href="../terms.html">Terms</a></nav>
</header>
<main class="doc">
<h1>{E(title)}</h1>
<p class="updated">Last updated <time datetime="{DATE}">{DATE_H}</time></p>

<p class="answer"><b>Short answer:</b> {short(m)}</p>

<div class="table"><table>
<tbody>
{rows}
</tbody>
</table></div>

<h2>With a USB cable</h2>
<ol>
  {cable}
</ol>

{bt}

<h2>Log your practice automatically</h2>
<p>Once the {E(name)} is connected, any app that reads MIDI works with it. <b>Plink</b> (our app) logs your practice by itself: time, streaks, the pieces you play and the spots where you stumble, with nothing to press.{plink_note} We test on a Roland FP-30X; other pianos send the same standard MIDI. Plink is <a href="{STORE}">on the App Store</a> for iPhone and iPad.</p>
<p class="source">Sources (read {DATE_H}): {srcs}. Specs can differ by region and year; check the label on your piano or its manual.</p>
<p>See also: {' · '.join(see)}.</p>

<p class="fine">{E(m['brand'])} and {E(m['model'])} are trademarks of their owners. Lightning is a trademark of Apple Inc. Plink is not affiliated with {E(m['brand'])}.</p>
</main>
<footer>
  <span>© 2026 Plink Piano</span>
  <a href="../guides/">Guides</a>
  <a href="../privacy.html">Privacy policy</a>
  <a href="../terms.html">Terms of use</a>
  <a href="mailto:support@plinkpiano.com">Contact</a>
  <a href="https://www.instagram.com/plinkpiano" rel="me noopener">Instagram</a>
  <a href="https://www.tiktok.com/@plinkpiano" rel="me noopener">TikTok</a>
  <a href="https://www.youtube.com/@plinkpiano" rel="me noopener">YouTube</a>
  <span>Roland, Yamaha, Kawai, Casio and other product names are trademarks of their owners; Plink is not affiliated with them.</span>
</footer>
</div>
</body>
</html>
'''

def hub():
    rows = ['<tr><th scope="row"><a href="connect-roland-fp-30x-iphone.html">Roland FP-30X</a></th><td>Yes, built in</td><td>USB Computer</td></tr>']
    for m in M:
        rows.append(f'<tr><th scope="row"><a href="connect-{m["slug"]}-iphone.html">{E(m["brand"] + " " + m["model"])}</a></th><td>{E(BTWORD[m["bt"]])}</td><td>{E(pn(m))}</td></tr>')
    rows.sort(key=lambda r: r.split('">', 2)[2])
    title = 'Connect your digital piano to an iPhone or iPad: guides for 20 models'
    desc = 'Which popular digital pianos have Bluetooth MIDI, which USB port to use, and the cable to buy. Roland, Yamaha, Kawai, Casio, Korg and Alesis models.'
    p = page(M[0])
    head = p[:p.index('<main class="doc">')]
    head = head.replace(p[p.index('<title>'):p.index('</title>') + 8], f'<title>{E(title)}</title>')
    import re
    head = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(desc)}">', head)
    head = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{E(title)}">', head)
    head = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(desc)}">', head)
    u = 'https://plinkpiano.com/guides/connect-digital-piano-iphone-by-model.html'
    head = re.sub(r'https://plinkpiano.com/guides/connect-roland-fp-10-iphone.html', u, head)
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": title, "description": desc, "datePublished": DATE, "dateModified": DATE, "mainEntityOfPage": u,
          "publisher": {"@type": "Organization", "@id": "https://plinkpiano.com/#organization", "name": "Plink Piano", "url": "https://plinkpiano.com/"}}
    head = re.sub(r'<script type="application/ld\+json">.*?</script>', '<script type="application/ld+json">\n' + json.dumps(ld, indent=2) + '\n</script>', head, flags=re.S)
    tail = p[p.index('</main>'):]
    body = f'''<main class="doc">
<h1>{E(title)}</h1>
<p class="updated">Last updated <time datetime="{DATE}">{DATE_H}</time></p>
<p class="answer"><b>Short answer:</b> every piano below sends MIDI over a USB cable, which iPhones and iPads read without drivers. Bluetooth MIDI is built into the Roland and Kawai models listed here; most Yamaha models have Bluetooth audio only or none, and Casio’s Privia models get it from the WU-BT10 adapter.</p>
<div class="table"><table>
<thead><tr><th>Piano</th><th>Bluetooth MIDI</th><th>Port for a phone</th></tr></thead>
<tbody>
{chr(10).join(rows)}
</tbody>
</table></div>
<p>Bluetooth audio is not Bluetooth MIDI: audio plays your phone’s music through the piano, while MIDI sends the notes you play to apps. Apps that track or teach need MIDI.</p>
<p>Your model isn’t here? Read <a href="beginner-digital-piano-iphone-midi.html">Will my beginner digital piano work with a practice app on iPhone?</a>, or look for "USB to Host" or "Bluetooth MIDI" in its specifications.</p>
<p><b>Plink</b> (our app) logs practice by itself from any of these pianos: time, streaks, pieces and the spots where you stumble. It is <a href="{STORE}">on the App Store</a> for iPhone and iPad.</p>
<p class="fine">Model facts come from each maker’s specifications (sources on each guide), read {DATE_H}.</p>
'''
    return head + body + tail

for m in M:
    open(OUT + f"connect-{m['slug']}-iphone.html", 'w').write(page(m))
open(OUT + 'connect-digital-piano-iphone-by-model.html', 'w').write(hub())
print(len(M), 'pages + hub')
