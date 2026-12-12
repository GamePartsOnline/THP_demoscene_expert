# Next Effect

**FR** | [EN](#english)

> La démoscène, effet après effet.

Site en ligne : https://gamepartsonline.github.io/THP_demoscene_expert/

## Le projet

Next Effect explique ce qu'est la démoscène : une communauté internationale d'artistes numériques, née au milieu des années 1980, qui crée des démos, des programmes produisant en temps réel images, animations et musique. Le site est un exercice réalisé dans le cadre de The Hacking Project. Il n'a aucun lien avec scene.org, pouet.net, demoparty.net ni avec les organisateurs des parties citées.

Le site n'a aucun but commercial : il est fait pour le partage, sans publicité ni collecte de données.

Le site est bilingue (bouton FR / EN) et propose un thème clair et un thème sombre.

## Les pages

| Page | Contenu |
|---|---|
| `index.html` | Accueil : manifeste, repères, quatre productions de référence vérifiées sur pouet.net, disciplines |
| `journal.html` | Journal de bord de toutes les demoparties de 2026 et 2027, avec filtres et pagination |
| `actualites.html` | Actualités de news.scene.org et dernières productions de pouet.net |
| `annuaire.html` | Annuaire de plus de 80 sites vérifiés, classés par ordre alphabétique, avec filtres par rubrique et par lettre, et pagination |

Les effets visuels (plasma, tunnel, champ d'étoiles, barres de couleurs) sont calculés en direct par le navigateur. Seule exception : sur la page Actualités, les images des productions sont affichées depuis pouet.net (lien direct, sans copie), avec le nom de leur auteur et un lien vers leur fiche.

## Mise à jour automatique

Une tâche GitHub Actions (`.github/workflows/veille.yml`) tourne chaque jour à 05:23 UTC. Elle relance la veille et enregistre `data/parties.json` et `data/news.json` s'ils ont changé. GitHub Pages republie ensuite le site.

## Travailler en local

Il faut Python 3 et pnpm.

```bash
pnpm run dev      # serveur local sur http://localhost:4321
pnpm run veille   # met à jour le journal des parties et les actualités
pnpm run build    # réassemble journal, actualités et annuaire après une modification
pnpm run og       # refait l'image de partage img/og-demoscene.png
```

Pour modifier le menu ou le pied de page : changer `index.html`, recopier le bloc dans `tools/parts/`, puis lancer `pnpm run build`. Les sites de l'annuaire sont dans `data/links.json`.

## Technique

- HTML, CSS et JavaScript sans framework ; Bootstrap 5.3 et Font Awesome 6.5 par CDN, avec empreintes d'intégrité (SRI)
- Politique de sécurité du contenu (CSP) en balise meta, `security.txt`
- Respect de l'option « réduire les animations », navigation au clavier, cibles de 44 px, aucun défilement horizontal
- Méta description, Open Graph, Twitter Card, données structurées JSON-LD, URL canonique

## Sources

Les sources des textes sont listées dans la rubrique « Articles et sources » de l'annuaire.

---

<a id="english"></a>

# Next Effect

[FR](#next-effect) | **EN**

> The demoscene, effect after effect.

Live site: https://gamepartsonline.github.io/THP_demoscene_expert/

## The project

Next Effect explains the demoscene: an international community of digital artists that emerged in the mid-1980s and creates demos, programs that generate images, animation and music in real time. The site is a training project made at The Hacking Project. It is not affiliated with scene.org, pouet.net, demoparty.net or the organisers of the parties mentioned.

The site has no commercial purpose: it is made for sharing, with no ads and no data collection.

The site is bilingual (FR / EN switch) and offers a light and a dark theme.

## Pages

| Page | Content |
|---|---|
| `index.html` | Home: manifesto, milestones, four landmark productions checked on pouet.net, the crafts |
| `journal.html` | Log of every demoparty in 2026 and 2027, with filters and pagination |
| `actualites.html` | News from news.scene.org and the latest releases on pouet.net |
| `annuaire.html` | Directory of over 80 verified websites, sorted A to Z, filterable by section and letter, paginated |

Visual effects (plasma, tunnel, starfield, raster bars) are computed live by the browser. One exception: on the News page, release images are shown from pouet.net (direct link, no copy), with their author's name and a link to their page.

## Automatic updates

A GitHub Actions job (`.github/workflows/veille.yml`) runs every day at 05:23 UTC. It runs the watch scripts and commits `data/parties.json` and `data/news.json` when they change. GitHub Pages then republishes the site.

## Local development

Requires Python 3 and pnpm.

```bash
pnpm run dev      # local server on http://localhost:4321
pnpm run veille   # refresh the party log and the news
pnpm run build    # rebuild the log, news and directory pages after a change
pnpm run og       # regenerate the share image img/og-demoscene.png
```

To change the menu or footer: edit `index.html`, copy the block into `tools/parts/`, then run `pnpm run build`. Directory entries live in `data/links.json`.

## Tech

- Plain HTML, CSS and JavaScript; Bootstrap 5.3 and Font Awesome 6.5 from CDN with Subresource Integrity
- Content Security Policy meta tag, `security.txt`
- Honours "reduce motion", keyboard navigation, 44 px targets, no horizontal scrolling
- Meta description, Open Graph, Twitter Card, JSON-LD structured data, canonical URL

## Sources

Sources for the texts are listed in the "Articles and sources" section of the directory.
