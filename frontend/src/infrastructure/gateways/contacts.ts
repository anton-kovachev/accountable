import type { ContactGateway } from "@/application/ports";
import type { Contact, ContactDetail } from "@/domain/contact";

import { http } from "../http-client";
import { fromApi, toApi } from "../mappers";

const PATH = "/api/contacts";

const one = async (response: Promise<unknown>) => fromApi<Contact>(await response);

export const contactGateway: ContactGateway = {
  async list({ search, status, includeRetired }) {
    return fromApi<Contact[]>(
      await http.get(PATH, { search, status, include_retired: includeRetired }),
    );
  },
  async get(id, { includeCancelled }) {
    return fromApi<ContactDetail>(
      await http.get(`${PATH}/${id}`, { include_cancelled: includeCancelled }),
    );
  },
  create: (values) => one(http.post(PATH, toApi(values))),
  update: (id, values) => one(http.patch(`${PATH}/${id}`, toApi(values))),
  retire: (id) => one(http.post(`${PATH}/${id}/retire`)),
  restore: (id) => one(http.post(`${PATH}/${id}/restore`)),
};
