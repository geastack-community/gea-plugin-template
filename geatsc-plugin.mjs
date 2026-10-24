// The geatsc compiler plugin for @your-scope/example.
//
// Pure data: it states what each name renders to. The C++ behind the names is
// in native/. Load it with GEA_EXTRA_GEATSC_PLUGINS=<path to this file>.

import { inertPluginInstance } from '@geastack/compiler/plugin'
import {
  declarationModules,
  hostConstructors,
  hostFunctions,
  hostMembers,
  hostPreambles,
  nativeIncludes,
  nativeTypes,
} from './plugin-tables.mjs'

export const examplePlugin = {
  name: 'your-scope-example',
  instantiate: () => ({
    ...inertPluginInstance,
    capabilities: {
      ...inertPluginInstance.capabilities,
      nativeTypes,
      nativeIncludes,
      hostConstructors,
      hostMembers,
      hostFunctions,
      hostPreambles,
      declarationModules,
    },
  }),
}

export default examplePlugin
