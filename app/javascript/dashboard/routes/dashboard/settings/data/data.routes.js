import { frontendURL } from '../../../../helper/URLHelper';

export default {
  routes: [
    {
      path: frontendURL('accounts/:accountId/settings/data'),
      component: () => import('../SettingsWrapper.vue'),
      children: [
        {
          path: '',
          name: 'settings_data_imports',
          component: () => import('./Index.vue'),
          meta: {
            permissions: ['administrator', 'contact_manage'],
            reuseOnQueryChange: true,
          },
        },
        {
          path: 'exports/:dataExportId',
          name: 'settings_data_export_show',
          component: () => import('./ExportShow.vue'),
          meta: { permissions: ['administrator', 'contact_manage'] },
        },
        {
          path: ':dataImportId',
          name: 'settings_data_import_show',
          component: () => import('./Show.vue'),
          meta: {
            permissions: ['administrator', 'contact_manage'],
          },
        },
      ],
    },
  ],
};
