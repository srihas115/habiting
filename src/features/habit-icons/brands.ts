import { gymIcons } from "./gyms";
import { restaurantIcons } from "./restaurants";

/** One rendering/search allowlist; category catalogs keep their existing stored IDs. */
export const brandIcons = { ...restaurantIcons, ...gymIcons };
