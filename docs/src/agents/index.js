import {harikrishnan} from "./harikrishnan.js";
import {jeeva} from "./jeeva.js";
import {akshay} from "./akshay.js";
import {avaninth} from "./avaninth.js";
import {girijan} from "./girijan.js";
export const agents=[harikrishnan,jeeva,akshay,avaninth,girijan];
export const agentMap=Object.fromEntries(agents.map(a=>[a.id,a]));
