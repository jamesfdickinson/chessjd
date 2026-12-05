/* Shared by the plain content pages (help, host, contact, pricing, privacy, terms,
   refunds, 404): analytics only. A page that starts showing data gets its own script. */
import { config } from "../config.js";
import { Analytics } from "../analytics.js";

Analytics.start(config.GA_MEASUREMENT_ID);
