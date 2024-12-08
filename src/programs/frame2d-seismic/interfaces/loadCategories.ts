export const loadCategoriesObject = {
  dead: {
    name: "dead",
    colorLight: "#885DD9",
    colorDark: "#9370DB",
    description: "Carga muerta",
    icon: "🧱",
  },
  live: {
    name: "live",
    colorLight: "#00B300",
    colorDark: "#00CF00",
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

export type ILoadCategoriesTypes = keyof typeof loadCategoriesObject;

export const loadCategoriesArray: ILoadCategoriesTypes[] = Object.keys(
  loadCategoriesObject,
) as ILoadCategoriesTypes[];
