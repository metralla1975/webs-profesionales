import { Hero } from "@/components/sections/hero";
import { Manifesto } from "@/components/sections/manifesto";
import { MenuList } from "@/components/sections/menu-list";
import { Gallery } from "@/components/sections/gallery";
import { Contact } from "@/components/sections/contact";
import { Marquee } from "@/components/motion/marquee";

export default function Home() {
  return (
    <>
      <Hero />
      <Manifesto />
      <MenuList />
      <Gallery />
      <Marquee
        className="border-y border-line py-8 font-display text-4xl font-light italic sm:text-6xl"
        items={["Fuego de encina", "Producto de lonja", "Bodega natural", "Temporada"]}
      />
      <Contact />
    </>
  );
}
