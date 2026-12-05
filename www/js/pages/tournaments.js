/* Tournaments page (tournaments/index.html): analytics and every upcoming tournament. */
import { config } from "../config.js";
import { Analytics } from "../analytics.js";
import { TournamentApi } from "../data.js";
import { TournamentList } from "../tournament-list.js";

Analytics.start(config.GA_MEASUREMENT_ID);
new TournamentList(document.querySelector("[data-tournament-list]"), new TournamentApi(config)).render();
