// @vitest-environment happy-dom
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { Carousel } from "../src/molecules/carousel"

const slides = Array.from({ length: 6 }, (_, index) => ({
  id: `banner-${index}`,
  content: <a href={`/offer/${index}`}>Offer {index}</a>,
}))

describe("Carousel before layout is measured", () => {
  it.each([
    { props: {}, visible: [0] },
    { props: { autoSize: true, slidesPerMove: 2, page: 1 }, visible: [0] },
    { props: { defaultPage: 2 }, visible: [0] },
    { props: { defaultPage: 1, page: 3 }, visible: [0] },
    {
      props: { slidesPerPage: 3, slidesPerMove: 2, page: 1 },
      visible: [0, 1, 2],
    },
    {
      props: {
        slidesPerPage: 2,
        slidesPerMove: "auto" as const,
        defaultPage: 2,
      },
      count: 5,
      visible: [0, 1],
    },
    { props: { slidesPerPage: 8 }, visible: [0, 1, 2, 3, 4, 5] },
  ])(
    "exposes the unscrolled viewport for $props",
    ({ props, visible, count = slides.length }) => {
      const root = document.createElement("div")
      root.innerHTML = renderToString(
        <Carousel id="home-carousel" slideCount={count} {...props}>
          <Carousel.Slides slides={slides.slice(0, count)} />
        </Carousel>
      )
      const items = root.querySelectorAll('[data-part="item"]')
      expect(items).toHaveLength(count)
      items.forEach((item, index) => {
        const hidden = !visible.includes(index)
        expect(item.getAttribute("aria-hidden")).toBe(hidden ? "true" : null)
        expect(item.hasAttribute("inert")).toBe(hidden)
        expect(item.hasAttribute("data-inview")).toBe(!hidden)
      })
    }
  )
})
