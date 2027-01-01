import type { ActivityGateway } from "@/application/ports";
import type { Activity } from "@/domain/activity";

import { http } from "../http-client";
import { fromApi, toApi } from "../mappers";

const PATH = "/api/activities";

const one = async (response: Promise<unknown>) => fromApi<Activity>(await response);

export const activityGateway: ActivityGateway = {
  async timeline(recordType, recordId) {
    return fromApi<Activity[]>(
      await http.get(PATH, { record_type: recordType, record_id: String(recordId) }),
    );
  },
  add: (values) => one(http.post(PATH, toApi(values))),
  update: (id, values) => one(http.patch(`${PATH}/${id}`, toApi(values))),
  completeFollowUp: (id) => one(http.post(`${PATH}/${id}/complete-follow-up`)),
};
