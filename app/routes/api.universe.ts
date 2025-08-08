import type { Route } from "./+types/api.universe";
import { data } from "react-router";
import { ipfsService } from "~/lib/ipfs";

export async function loader({ request }: Route.LoaderArgs) {
  try {
    const thoughts = await ipfsService.getSharedUniverse();
    return data({ thoughts, authorId: ipfsService.getAuthorId() });
  } catch (error) {
    console.error("Failed to load universe:", error);
    return data({ thoughts: [], authorId: ipfsService.getAuthorId() });
  }
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return data({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const thoughtData = await request.json();
    const thought = await ipfsService.uploadThought(thoughtData);
    return data({ success: true, thought });
  } catch (error) {
    console.error("Failed to upload thought:", error);
    return data({ error: "Failed to upload thought" }, { status: 500 });
  }
}
