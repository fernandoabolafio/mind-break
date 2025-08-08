import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("universe", "routes/universe.tsx"),
  route("api/universe", "routes/api.universe.ts"),
] satisfies RouteConfig;
