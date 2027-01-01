import type { DealGateway } from "@/application/ports";
import type { Deal, DealDetail } from "@/domain/deal";
import type { Pipeline } from "@/domain/pipeline";

import { http } from "../http-client";
import { fromApi, toApi } from "../mappers";

const PATH = "/api/deals";

const one = async (response: Promise<unknown>) => fromApi<Deal>(await response);

export const dealGateway: DealGateway = {
  async list({ search, includeCancelled }) {
    return fromApi<Deal[]>(
      await http.get(PATH, { search, include_cancelled: includeCancelled }),
    );
  },
  async get(id) {
    return fromApi<DealDetail>(await http.get(`${PATH}/${id}`));
  },
  create: (values) => one(http.post(PATH, toApi(values))),
  update: (id, values) => one(http.patch(`${PATH}/${id}`, toApi(values))),
  cancel: (id) => one(http.post(`${PATH}/${id}/cancel`)),
  restore: (id, mainContactId) =>
    one(
      http.post(
        `${PATH}/${id}/restore`,
        mainContactId === undefined ? undefined : toApi({ mainContactId }),
      ),
    ),
  move: (id, move) => one(http.post(`${PATH}/${id}/move`, toApi(move))),
  reopen: (id, reopen) => one(http.post(`${PATH}/${id}/reopen`, toApi(reopen))),
  async pipeline() {
    return fromApi<Pipeline>(await http.get("/api/pipeline"));
  },
};
