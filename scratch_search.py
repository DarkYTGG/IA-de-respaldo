import urllib.request, re, urllib.parse

queries = [
    'Bancos de Baterias 125 VDC subestacion',
    'malla de puesta a tierra subestacion',
    'rele de proteccion electrica',
    'sistema SCADA subestacion',
    'interruptor de potencia SF6 breaker',
    'transformador de potencia subestacion',
    'gravilla subestacion electrica'
]

for q in queries:
    url = 'https://www.youtube.com/results?search_query=' + urllib.parse.quote(q)
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        html = urllib.request.urlopen(req).read().decode('utf-8')
        matches = re.findall(r'"videoId":"(.*?)"', html)
        if matches:
            # Avoid duplicates and short strings
            ids = [m for m in matches if len(m) == 11]
            if ids:
                print(f'{q} -> {ids[0]}')
            else:
                print(f'{q} -> Not found')
        else:
            print(f'{q} -> Not found')
    except Exception as e:
        print(f'{q} -> Error: {e}')
