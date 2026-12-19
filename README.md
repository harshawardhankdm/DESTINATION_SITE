# ladakh: climb to dawn

A one-page, scroll-driven travel experience for first-time visitors planning about seven days in Ladakh, India. Built with plain HTML, CSS, vanilla JavaScript, GSAP, ScrollTrigger, and Lenis.

## Design decision

The page is one continuous climb, with a real night sky, sun, prayer flags and an altitude ruler all driven by scroll, so the visitor feels the height of Ladakh instead of reading about it. Inline SVG mountain ridges, contour lines and a seeded canvas starfield keep the hero fast and resilient, while progressive enhancement keeps every word readable even if JavaScript is disabled or reduced motion is preferred.

## Structure

```text
index.html        Semantic markup, inline SVG mountains, prayer flags, route map, pinned CDNs
css/styles.css    Palette tokens, Syne variable font + Hanken Grotesk scale, scene layout
js/stars.js       Seeded canvas starfield, Milky Way, twinkle, dawn fade, rare shooting star
js/main.js        Loader, Lenis + ScrollTrigger sync, hero, ruler, route, highlights, tip, footer
assets/img/       Four locally stored WebP photos (max 1800px wide, no hotlinking)
README.md         Local run notes, credits, and design decision
```

## Run locally

No build step, backend, or package install is required.

- Open `index.html` directly in a modern browser, or
- Serve the directory locally:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Credits

Built for the Beyontrix Website Development Internship, Round 2.

### Photographs (Pexels, free licence)

All photos are stored locally as WebP in `assets/img/` and used free under the [Pexels Licence](https://www.pexels.com/license/).

| File | Subject | Photographer | Source |
| :--- | :--- | :--- | :--- |
| `assets/img/pangong-tso.webp` | Dramatic landscape of Pangong Lake, Ladakh (1800x1200) | [Simranpreet Singh](https://www.pexels.com/@simarphotos/) | [Pexels #32909865](https://www.pexels.com/photo/dramatic-landscape-of-pangong-lake-ladakh-32909865/) |
| `assets/img/nubra-valley.webp` | Panoramic view of Nubra Valley, Ladakh (1800x1200) | [Annika K](https://www.pexels.com/@annika-k-3573896/) | [Pexels #40120363](https://www.pexels.com/photo/panoramic-view-of-nubra-valley-in-ladakh-india-40120363/) |
| `assets/img/thiksey-monastery.webp` | Aerial view of Thiksey Monastery, Ladakh (1800x1013) | [Explore India and Beyond](https://www.pexels.com/@explore-india-and-beyond-2149693275/) | [Pexels #30743691](https://www.pexels.com/photo/aerial-view-of-thiksey-monastery-in-ladakh-india-30743691/) |
| `assets/img/ladakh-wide.webp` | Scenic wide view of Nubra Valley, Ladakh (1800x1012) | [Saakshi Yadav](https://www.pexels.com/@saakshi-yadav-88955303/) | [Pexels #38450132](https://www.pexels.com/photo/scenic-view-of-nubra-valley-in-ladakh-38450132/) |

### Typefaces (Google Fonts)

- [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) (variable font, optical size 12 to 96, weights 400 to 800) for the hero `ladakh` headline
- [Syne](https://fonts.google.com/specimen/Syne) (variable font, weights 400 to 800) for section display headlines
- [Hanken Grotesk](https://fonts.google.com/specimen/Hanken+Grotesk) (weights 400, 500, 600) for body copy and tabular altitude figures

### Motion libraries (pinned CDN versions)

- [GSAP 3.12.5](https://gsap.com/) (`cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js`)
- [ScrollTrigger 3.12.5](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) (`cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js`)
- [Lenis 1.1.13](https://lenis.darkroom.engineering/) (`cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js`)

### Route references

- [Pangong Tso (Wikipedia)](https://en.wikipedia.org/wiki/Pangong_Tso)
- [Nubra Valley (Wikipedia)](https://en.wikipedia.org/wiki/Nubra_Valley)
- [Thiksey Monastery (Wikipedia)](https://en.wikipedia.org/wiki/Thiksey_Monastery)
