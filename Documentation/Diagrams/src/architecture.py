"""Génère le diagramme d'architecture globale FoodGo (SVG + PNG).
Usage : python3 architecture.py   (nécessite cairosvg pour le PNG)
"""
from pathlib import Path

W, H = 1480, 1110
RED, DARK, GREY, LIGHT = "#b00000", "#3a3a3a", "#9a9a9a", "#f6f6f6"
BLUE, ORANGE = "#1f6feb", "#e08a00"
F = "Inter, DejaVu Sans, Arial, sans-serif"

out = []
def add(s): out.append(s)

def box(x, y, w, h, title, sub="", fill="white", stroke=GREY, tcol=DARK, scol="#666", sw=1.4, r=12, tsize=15):
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')
    cy = y + h / 2
    if sub:
        add(f'<text x="{x+w/2}" y="{cy-4}" text-anchor="middle" font-size="{tsize}" font-weight="700" fill="{tcol}">{title}</text>')
        for i, line in enumerate(sub.split("|")):
            add(f'<text x="{x+w/2}" y="{cy+15+i*15}" text-anchor="middle" font-size="11.5" fill="{scol}">{line}</text>')
    else:
        add(f'<text x="{x+w/2}" y="{cy+5}" text-anchor="middle" font-size="{tsize}" font-weight="700" fill="{tcol}">{title}</text>')

def cyl(x, cy, w, h, title, sub, fill):
    y = cy - h / 2; e = 7
    add(f'<path d="M{x},{y+e} a{w/2},{e} 0 0,1 {w},0 v{h-2*e} a{w/2},{e} 0 0,1 {-w},0 z" fill="{fill}"/>')
    add(f'<ellipse cx="{x+w/2}" cy="{y+e}" rx="{w/2}" ry="{e}" fill="{fill}" stroke="white" stroke-opacity=".35"/>')
    add(f'<text x="{x+w/2}" y="{cy+4}" text-anchor="middle" font-size="13" font-weight="700" fill="white">{title}</text>')
    add(f'<text x="{x+w/2}" y="{cy+19}" text-anchor="middle" font-size="10.5" fill="#eee">{sub}</text>')

def line(pts, color=GREY, sw=1.6, dash=None, start=False, end=True):
    d = " ".join(("M" if i == 0 else "L") + f"{x},{y}" for i, (x, y) in enumerate(pts))
    mk = color.replace("#", "")
    a = (f' marker-end="url(#a{mk})"' if end else "") + (f' marker-start="url(#s{mk})"' if start else "")
    ds = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{sw}"{ds}{a}/>')

def label(x, y, t, color="#555", size=11, anchor="middle", weight="400"):
    add(f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-size="{size}" font-weight="{weight}" fill="{color}">{t}</text>')

add(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="{F}">')
add("<defs>")
for c in (GREY, DARK, BLUE, ORANGE, RED):
    k = c.replace("#", "")
    add(f'<marker id="a{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>')
    add(f'<marker id="s{k}" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M10,0 L0,5 L10,10 z" fill="{c}"/></marker>')
add("</defs>")
add(f'<rect width="{W}" height="{H}" fill="white"/>')
label(W/2, 44, "FoodGo – Architecture globale", DARK, 26, weight="800")
label(W/2, 70, "Plateforme de livraison de repas · Spring Boot · Spring Cloud · Keycloak · RabbitMQ · Docker Compose", "#777", 13)

DX, DY, DW, DH = 270, 100, 1180, 880
add(f'<rect x="{DX}" y="{DY}" width="{DW}" height="{DH}" rx="16" fill="none" stroke="{RED}" stroke-width="2" stroke-dasharray="9 6"/>')
label(DX+20, DY+30, "DOCKER HOST", RED, 15, "start", "800")
label(DX+150, DY+30, "docker-compose.yml", "#888", 12, "start")
label(DX+DW-20, DY+30, "Infrastructure commune : Groupe", "#666", 12, "end")

CX, CW, CH = 760, 330, 70
rows = [
    ("MS4 · payment-service", ":8084 · Malek Knani", "/api/payments/**", ("DB4", "MySQL", "#4a4a4a")),
    ("MS2 · order-service", ":8082 · Mohamed Malek Tebbini", "/api/orders/**", ("DB2", "H2", "#4a4a4a")),
    ("MS1 · restaurant-service", ":8081 · Hanin Saidi", "/api/restaurants/**", ("DB1", "H2", "#4a4a4a")),
    ("MS3 · delivery-service", ":8083 · Rania Kachroud", "/api/deliveries/**", ("DB3", "H2", "#4a4a4a")),
    ("MS6 · review-service", ":8086 · Ezdin Jlidi", "/api/reviews/**", ("DB6", "H2", "#4a4a4a")),
    ("MS7 · notification-service", ":8087 · Yassmine Gragba", "/api/notifications/**", ("DB7", "H2", "#4a4a4a")),
    ("MS5 · tracking-service", ":8085 · Groupe — technologie avancée", "/api/tracking/**", ("DB5", "MongoDB", RED)),
]
Y0, STEP = 186, 116
centers = [Y0 + i * STEP for i in range(len(rows))]

GX, GY, GW, GH = 320, centers[2] - 40, 230, 80
TX = 600
line([(GX+GW, centers[2]), (TX, centers[2])], DARK, 2, end=False)
line([(TX, centers[0]), (TX, centers[-1])], DARK, 2, end=False)
for (t, s, route, db), cy in zip(rows, centers):
    line([(TX, cy), (CX - 2, cy)], DARK, 1.8)
    label(TX + 8, cy - 8, route, DARK, 11, "start")

for (t, s, route, db), cy in zip(rows, centers):
    is5 = t.startswith("MS5")
    box(CX, cy - CH/2, CW, CH, t, s, fill="#fdeaea" if is5 else "white", stroke=RED if is5 else GREY, sw=1.8 if is5 else 1.4)
    cyl(CX + CW + 60, cy, 86, 60, db[0], db[1], db[2])
    line([(CX + CW + 2, cy), (CX + CW + 56, cy)], GREY, 1.6, start=True)

def feign(from_i, to_i, text, x):
    a, b = centers[from_i], centers[to_i]
    if a > b:
        p1, p2 = (x, a - CH/2 - 2), (x, b + CH/2 + 4)
    else:
        p1, p2 = (x, a + CH/2 + 2), (x, b - CH/2 - 4)
    line([p1, p2], BLUE, 2)
    label(x + 10, (a + b) / 2 + 4, text, BLUE, 11, "start", "600")

feign(0, 1, "Feign : montant de la commande", CX + 40)
feign(1, 2, "Feign : plats, prix, disponibilité", CX + 40)
feign(3, 2, "Feign : adresse de retrait", CX + 40)
feign(4, 3, "Feign : commande livrée ?", CX + 40)

BX, BW = 1300, 56
by1, by2 = centers[0] - 30, centers[-1] + 50
add(f'<rect x="{BX}" y="{by1}" width="{BW}" height="{by2-by1}" rx="14" fill="#fff4e5" stroke="{ORANGE}" stroke-width="1.8"/>')
mx, my = BX + BW/2, (by1 + by2) / 2
add(f'<text transform="translate({mx+5},{my}) rotate(-90)" text-anchor="middle" font-size="14" font-weight="800" fill="{ORANGE}">RabbitMQ · exchange foodgo.events</text>')
bus_links = {0: "pub", 1: "both", 2: "sub", 3: "both", 4: "pub", 5: "sub", 6: "sub"}
for i, kind in bus_links.items():
    cy = centers[i]; yb = cy + CH/2 + 14
    pts = [(CX + CW - 30, cy + CH/2 + 1), (CX + CW - 30, yb), (BX - 2, yb)]
    if kind == "sub":
        pts = [(BX - 2, yb), (CX + CW - 30, yb), (CX + CW - 30, cy + CH/2 + 3)]
    line(pts, ORANGE, 1.8, dash="6 4", start=(kind == "both"), end=True)
label(BX - 14, centers[0] + CH/2 + 10, "payment.completed / failed", ORANGE, 10, "end")
label(BX - 14, centers[1] + CH/2 + 10, "order.created · order.status.changed", ORANGE, 10, "end")
label(BX - 14, centers[2] + CH/2 + 10, "review.created → note moyenne", ORANGE, 10, "end")
label(BX - 14, centers[3] + CH/2 + 10, "delivery.status.changed", ORANGE, 10, "end")
label(BX - 14, centers[4] + CH/2 + 10, "review.created", ORANGE, 10, "end")
label(BX - 14, centers[5] + CH/2 + 10, "événements → notifications", ORANGE, 10, "end")
label(BX - 14, centers[6] + CH/2 + 10, "consomme tous les événements", ORANGE, 10, "end")

box(GX, GY, GW, GH, "API Gateway", "Spring Cloud Gateway · :8080|routage lb:// · validation JWT", fill=DARK, stroke=DARK, tcol="white", scol="#ddd", tsize=17)
box(GX, centers[0] - 44, GW, 76, "Config Server", "Spring Cloud Config · :8888|Backend/config-repo")
box(GX, centers[1] - 34, GW, 60, "Eureka Server", "registre des services · :8761")
KY = centers[3] + 10
box(GX, KY, GW, 76, "Keycloak", "realm foodgo · :8180|CLIENT · OWNER · COURIER · ADMIN", stroke=RED, tcol=RED, sw=2)
line([(GX + GW/2, GY + GH + 2), (GX + GW/2, KY - 3)], RED, 1.6, dash="6 4", start=True)
label(GX + GW/2 + 8, (GY + GH + KY) / 2 + 4, "validation JWT", RED, 11, "start")
label(GX + GW/2, centers[6] + 20, "Tous les MS s'enregistrent dans Eureka", "#777", 11)
label(GX + GW/2, centers[6] + 36, "et chargent leur config depuis Config Server", "#777", 11)

FX, FW = 30, 190
box(FX, centers[0] - 30, FW, 66, "Utilisateurs", "Client · Restaurateur|Livreur · Admin", fill=LIGHT)
box(FX, GY, FW, GH, "Front-end", "Angular 18 · :4200|keycloak-angular · Leaflet", fill=DARK, stroke=DARK, tcol="white", scol="#ddd", tsize=17)
label(FX + FW/2, GY + GH + 22, "Réalisé par le groupe", "#777", 11)
line([(FX + FW/2, centers[0] + 38), (FX + FW/2, GY - 3)], GREY, 1.6)
line([(FX + FW + 2, centers[2] - 10), (GX - 3, centers[2] - 10)], DARK, 2)
line([(GX - 3, centers[2] + 10), (FX + FW + 2, centers[2] + 10)], DARK, 2)
label((FX + FW + GX) / 2, centers[2] - 22, "REST + JWT", DARK, 11, weight="600")
line([(FX + FW/2, GY + GH + 32), (FX + FW/2, KY + 38), (GX - 3, KY + 38)], RED, 1.6, dash="6 4")
label(FX + FW/2 + 8, KY + 30, "login OIDC + PKCE", RED, 11, "start")

LY = DY + DH + 40
items = [(DARK, None, "Requête REST via l'API Gateway"), (BLUE, None, "Synchrone · OpenFeign (lb:// via Eureka)"),
         (ORANGE, "6 4", "Asynchrone · RabbitMQ (topic)"), (RED, "6 4", "Sécurité · Keycloak / JWT")]
x = 120
for c, d, t in items:
    line([(x, LY), (x + 40, LY)], c, 2.2, dash=d)
    label(x + 50, LY + 4, t, "#444", 12.5, "start")
    x += 330
label(W/2, LY + 40, "Équipe de 6 : un microservice et une base par étudiant (MS1–MS4, MS6, MS7) · MS5 et infrastructure communs au groupe", "#888", 12)
add("</svg>")

here = Path(__file__).resolve().parent.parent
svg = "\n".join(out)
(here / "01-architecture-globale.svg").write_text(svg, encoding="utf-8")
try:
    import cairosvg
    cairosvg.svg2png(bytestring=svg.encode(), write_to=str(here / "01-architecture-globale.png"), output_width=W * 2)
except ImportError:
    print("cairosvg absent : seul le SVG a été généré")
print("ok")
