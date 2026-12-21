export type Module = { title: string; table: string; fields: string[]; statuses?: string[] }
const m = (title: string, table: string, fields: string, statuses?: string): Module =>
  ({ title, table, fields: fields.split(' '), statuses: statuses?.split(' ') })
export const modules: Module[] = [
  m('Appointments', 'appointments', 'name phone start duration type status reminder notes', 'pending confirmed rejected cancelled completed'),
  m('Patients', 'patients', 'name phone email notes'),
  m('Enquiries', 'enquiries', 'name phone source status follow_up notes', 'new contacted converted closed'),
  m('Telemedicine leads', 'leads', 'name phone service source status assignee follow_up notes', 'new contacted converted lost'),
  m('Tasks', 'tasks', 'title assignee due priority status', 'open in_progress done'),
  m('Inventory', 'inventory', 'name category quantity min_stock unit_cost supplier'),
  m('Stock history', 'stock_moves', 'item_id change note'),
  m('Bookkeeping', 'finance', 'kind amount category date method description'),
  m('Clinic details', 'settings', 'name value'),
  m('FAQs', 'faqs', 'question answer'),
  m('Staff', 'staff', 'name email role'),
  m('Chat history', 'conversations', 'message reply escalated'),
]
