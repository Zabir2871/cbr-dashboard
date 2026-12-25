// Lets Android and iOS add the dashboard to the home screen.
export default function manifest() {
  return {
    name: "CBR Dashboard",
    short_name: "CBR",
    description: "Comprehensive Book Rating: one score out of 100 for any book.",
    start_url: "/",
    display: "standalone",
    background_color: "#141627",
    theme_color: "#141627",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
