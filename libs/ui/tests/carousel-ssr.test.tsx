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
    { props: { autoSize: true, page: 1 }, visible: [1] },
    { props: { defaultPage: 2 }, visible: [2] },
    { props: { defaultPage: 1, page: 3 }, visible: [3] },
    {
      props: { slidesPerPage: 3, slidesPerMove: 2, page: 1 },
      visible: [2, 3, 4],
    },
    {
      props: { slidesPerPage: 2, slidesPerMove: "auto" as const, page: 2 },
      visible: [4, 5],
    },
    { props: { slidesPerPage: 8 }, visible: [0, 1, 2, 3, 4, 5] },
  ])("exposes only the initial page for $props", ({ props, visible }) => {
    const root = document.createElement("div")
    root.innerHTML = renderToString(
      <Carousel id="home-carousel" slideCount={slides.length} {...props}>
        <Carousel.Slides slides={slides} />
      </Carousel>
    )
    const items = root.querySelectorAll('[data-part="item"]')
    expect(items).toHaveLength(slides.length)
    items.forEach((item, index) => {
      const hidden = !visible.includes(index)
      expect(item.getAttribute("aria-hidden")).toBe(hidden ? "true" : null)
      expect(item.hasAttribute("inert")).toBe(hidden)
      expect(item.hasAttribute("data-inview")).toBe(!hidden)
    })
  })
})
