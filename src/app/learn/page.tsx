import Link from "next/link";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlayCircle } from "lucide-react";
import Image from "next/image";

const Page = () => {
  const videos = [
    {
      id: 1,
      title: "Guía de uso - Resortes",
      youtubeId: "lY4iRpKh2AM",
    },
    // { id: 2, title: "Guía de uso - Armaduras 2D", youtubeId: "PkZNo7MFNFg" },
    // { id: 3, title: "Guía de uso - Porticos 2D", youtubeId: "Ke90Tje7VS0" },
    // { id: 4, title: "Desarrollo Web Moderno", youtubeId: "0pThnRneDjw" },
  ];

  //youtu.be/lY4iRpKh2AM
  https: return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">Aprende como usarlos</h1>

      <section className="mb-16">
        <h2 className="mb-6 text-2xl font-semibold">Videos Recomendados</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {videos.map((video) => (
            <Card key={video.id} className="flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg">{video.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex-grow">
                <img
                  src={`https://img.youtube.com/vi/${video.youtubeId}/0.jpg`}
                  alt={`Thumbnail for ${video.title}`}
                  className="h-40 w-full rounded-md object-cover"
                />
              </CardContent>
              <CardFooter>
                <Link
                  href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <Button className="w-full">
                    <PlayCircle className="mr-2 h-4 w-4" /> Ver Video
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">
          Aprende a Crear tu Propio Programa por Ti Mismo
        </h2>
        <Card>
          <CardContent className="pt-6">
            <p className="mb-4">
              ¿Listo para dar el siguiente paso en tu viaje de aprendizaje?
              Nuestra lista de reproducción completa te guiará paso a paso en la
              creación de tu propio programa desde cero. Aprenderás conceptos
              fundamentales, mejores prácticas y trucos avanzados que te
              ayudarán a convertirte en un desarrollador competente.
            </p>
            <Link
              href="https://www.youtube.com/watch?v=NKSG9MbB2tI&list=PL5kTbEQCzWlqMJdKe3ZcMXjV3BseFjK_J"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button>
                <PlayCircle className="mr-2 h-4 w-4" /> Ver Lista de
                Reproducción Completa
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
};

export default Page;
