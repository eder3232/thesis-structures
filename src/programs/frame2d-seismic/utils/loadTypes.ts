export const loadTypesObject = {
  dead: {
    name: "dead",
    colorLight: "#808080",
    colorDark: "#D3D3D3",
    description: "Carga muerta",
    icon: "🧱",
  },
  live: {
    name: "live",
    colorLight: "#008000",
    colorDark: "#00FF00",
    description: "Carga viva",
    icon: "🌱",
  },
  // wind: {
  //   name: "wind",
  //   color: "#000000",
  //   description: "Carga de viento",
  //   icon: "💨",
  // },
  // earthquake: {
  //   name: "earthquake",
  //   colorLight: "#FF0000",
  //   colorDark: "#FF6347",
  //   description: "Carga sísmica",
  //   icon: "🌍",
  // },
  // others: {
  //   name: "others",
  //   colorLight: "#FF0000",
  //   colorDark: "#FF6347",
  //   description: "Otras cargas",
  //   icon: "📦",
  // },
} as const;

export type LoadType = keyof typeof loadTypesObject;
