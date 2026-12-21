"""Les polices du jeu et du guide, prêtes à glisser dans une feuille de style.

Les fichiers de police (au format woff2) viennent du paquet npm @fontsource
(installé par « npm install » à la racine d'atelier/). Ils sont encodés en
base64 directement dans le CSS : ainsi le guide et le jeu n'ont besoin
d'aucun fichier externe, et aucun site tiers n'est appelé.

  M : Atkinson Hyperlegible Mono (titres), en gras 700 et 800
  N : Atkinson Hyperlegible Next (texte), en 400, 600 et 700
"""
import base64
import pathlib

# Le dossier où npm a rangé les polices
A = str(pathlib.Path(__file__).resolve().parents[1] / 'node_modules/@fontsource') + '/'


def face(f, p, w):
    """Les règles @font-face de la police p, nommée f dans le CSS, en graisse w.

    Chaque police est coupée en deux morceaux : les lettres latines de base
    et les lettres accentuées plus rares (latin-ext). Le navigateur ne
    charge un morceau que si la page en a besoin (unicode-range).
    """
    s = ''
    for sub, ur in (('latin-ext', 'U+0100-02FF,U+1E00-1EFF'), ('latin', 'U+0000-00FF,U+0152-0153,U+2010-2027,U+20AC,U+2212')):
        b = base64.b64encode(open(f'{A}{p}/files/{p}-{sub}-{w}-normal.woff2', 'rb').read()).decode()
        s += f"@font-face{{font-family:'{f}';font-weight:{w};unicode-range:{ur};src:url(data:font/woff2;base64,{b})}}"
    return s


FONTS = face('M', 'atkinson-hyperlegible-mono', 700) + face('M', 'atkinson-hyperlegible-mono', 800) + ''.join(face('N', 'atkinson-hyperlegible-next', w) for w in (400, 600, 700))
