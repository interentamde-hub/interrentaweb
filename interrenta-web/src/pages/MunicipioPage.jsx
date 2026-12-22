import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { getPropertiesBySector } from "../services/property.service";
import Seo from "../components/common/Seo";
import { municipioSeo } from "../lib/seoContent";
import Navbar from "../components/layout/Navbar";
import PropertyCard from "../components/property/PropertyCard";
import { MUNICIPIOS } from "../data/municipios";


export default function MunicipioPage({ municipio }) {
  const config = MUNICIPIOS[municipio];
  const [properties, setProperties] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const carouselRef = useRef(null);

  useEffect(() => {
    if (!config) return;
    getPropertiesBySector(config.keyword).then(({ data }) => {
      setProperties(data || []);
      setLoading(false);
    });
  }, [config]);

  const filtered =
    filter === "all"
      ? properties
      : properties.filter((p) => p.contract_type === filter);

  const scrollCarousel = (dir) => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({
        left: dir === "left" ? -400 : 400,
        behavior: "smooth",
      });
    }
  };

  if (!config) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: "#131210" }}
      >
        <p style={{ color: "#bdb6a8" }}>Municipio no encontrado.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ backgroundColor: "#131210" }}>
      <Seo {...municipioSeo(municipio)} />

      <Navbar />

      {/* Hero del municipio */}
      <section
        className="pt-32 pb-16 sm:pt-40 sm:pb-24 px-4 sm:px-6 relative overflow-hidden"
        style={{ backgroundColor: "#131210" }}
      >
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full filter blur-[200px] opacity-10"
          style={{ backgroundColor: "#c9a45c" }}
        />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm mb-8 transition-colors hover:opacity-80"
            style={{ color: "#bdb6a8" }}
          >
            ← Volver al inicio
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="text-6xl mb-4">{config.emoji}</div>
            <h1
              className="text-4xl sm:text-5xl md:text-6xl font-bold mb-4 leading-tight"
              style={{ color: "#ece6da" }}
            >
              Propiedades en{" "}
              <span style={{ color: "#c9a45c" }}>{config.nombre}</span>
            </h1>
            <p className="text-lg sm:text-xl max-w-2xl mx-auto mb-8" style={{ color: "#bdb6a8" }}>
              {config.descripcion}
            </p>
            <p className="text-sm max-w-xl mx-auto" style={{ color: "#6b7280" }}>
              {config.detalle}
            </p>
          </motion.div>

          {/* Filtros */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="flex gap-3 justify-center flex-wrap mt-10"
          >
            {[
              { key: "all", label: "Todas" },
              { key: "arriendo", label: "Arriendo" },
              { key: "venta", label: "Venta" },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setFilter(item.key)}
                className="px-6 py-2.5 rounded-full font-medium transition-all hover:scale-105 text-sm"
                style={{
                  backgroundColor:
                    filter === item.key ? "#c9a45c" : "rgba(31,28,24, 0.8)",
                  color: filter === item.key ? "#131210" : "#ece6da",
                  border:
                    filter === item.key
                      ? "none"
                      : "1px solid rgba(201,164,92, 0.2)",
                }}
              >
                {item.label}
              </button>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Propiedades */}
      <section className="pb-24 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-8">
          <div className="flex items-center justify-between">
            <div
              className="px-6 py-3 rounded-2xl"
              style={{ backgroundColor: "#1f1c18" }}
            >
              <span className="text-2xl font-bold" style={{ color: "#c9a45c" }}>
                {filtered.length}
              </span>
              <span className="ml-2 text-sm" style={{ color: "#bdb6a8" }}>
                propiedades en {config.nombre}
              </span>
            </div>

            <div className="flex gap-3 md:hidden">
              <button
                onClick={() => scrollCarousel("left")}
                className="p-3 rounded-full transition-all hover:scale-110"
                style={{ backgroundColor: "#1f1c18", color: "#c9a45c" }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={() => scrollCarousel("right")}
                className="p-3 rounded-full transition-all hover:scale-110"
                style={{ backgroundColor: "#c9a45c", color: "#131210" }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-4 rounded-full"
              style={{ borderColor: "#1f1c18", borderTopColor: "#c9a45c" }}
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 px-4">
            <span className="text-6xl mb-4 block">🔍</span>
            <p className="text-xl mb-2" style={{ color: "#bdb6a8" }}>
              No hay propiedades disponibles en {config.nombre} aún
            </p>
            <p className="text-sm mb-6" style={{ color: "#6b7280" }}>
              Escríbenos por WhatsApp y te ayudamos a encontrar lo que buscas
            </p>
            <a
              href={`https://wa.me/573195227378?text=Hola, busco una propiedad en ${config.nombre}.`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all"
            >
              💬 Consultar disponibilidad
            </a>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:flex md:items-center md:gap-3 lg:gap-5">
            {/* Botón izquierda — espacio propio */}
            <button
              onClick={() => scrollCarousel("left")}
              aria-label="Anterior"
              data-cursor="hover"
              className="hidden md:flex flex-shrink-0 w-14 h-14 rounded-full items-center justify-center transition-all hover:scale-110 hover:bg-[#b8924a] cursor-pointer bg-[#c9a45c]"
              style={{ color: "#131210", boxShadow: "0 8px 28px rgba(0,0,0,0.5)" }}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Área del carrusel */}
            <div className="relative w-full md:flex-1 md:min-w-0">
              <div
                className="hidden sm:block absolute left-0 top-0 bottom-0 w-10 md:w-14 z-10 pointer-events-none"
                style={{ background: "linear-gradient(to right, #131210, transparent)" }}
              />
              <div
                ref={carouselRef}
                className="flex gap-4 sm:gap-6 overflow-x-auto pb-6 px-1 sm:px-2"
                style={{
                  scrollSnapType: "x mandatory",
                  scrollbarWidth: "none",
                  msOverflowStyle: "none",
                }}
              >
                {filtered.map((property, index) => (
                  <div
                    key={property.id}
                    className="w-[280px] sm:w-[320px] md:w-[360px] flex-shrink-0"
                    style={{ scrollSnapAlign: "start" }}
                  >
                    <PropertyCard property={property} index={index} />
                  </div>
                ))}
              </div>
              <div
                className="hidden sm:block absolute right-0 top-0 bottom-0 w-10 md:w-14 z-10 pointer-events-none"
                style={{ background: "linear-gradient(to left, #131210, transparent)" }}
              />
            </div>

            {/* Botón derecha — espacio propio */}
            <button
              onClick={() => scrollCarousel("right")}
              aria-label="Siguiente"
              data-cursor="hover"
              className="hidden md:flex flex-shrink-0 w-14 h-14 rounded-full items-center justify-center transition-all hover:scale-110 hover:bg-[#b8924a] cursor-pointer bg-[#c9a45c]"
              style={{ color: "#131210", boxShadow: "0 8px 28px rgba(0,0,0,0.5)" }}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </section>

      {/* CTA WhatsApp */}
      <section className="py-16 px-4 sm:px-6" style={{ backgroundColor: "#181613" }}>
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ color: "#ece6da" }}>
            ¿No encontraste lo que buscas en{" "}
            <span style={{ color: "#c9a45c" }}>{config.nombre}</span>?
          </h2>
          <p className="mb-6 text-sm" style={{ color: "#bdb6a8" }}>
            Cuéntanos qué necesitas y te buscamos la propiedad ideal
          </p>
          <a
            href={`https://wa.me/573195227378?text=Hola, estoy buscando una propiedad en ${config.nombre}.`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-8 py-4 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all hover:scale-105"
          >
            💬 Escríbenos por WhatsApp
          </a>
        </div>
      </section>

      {/* Footer mínimo */}
      <footer className="py-8 px-4 text-center" style={{ backgroundColor: "#0e0d0b" }}>
        <p className="text-xs" style={{ color: "#6b7280" }}>
          © 2025 InterRenta · Agencia Inmobiliaria Oriente Antioqueño ·{" "}
          <a href="/" className="hover:text-[#c9a45c] transition-colors">
            Inicio
          </a>
        </p>
      </footer>
    </div>
  );
}
