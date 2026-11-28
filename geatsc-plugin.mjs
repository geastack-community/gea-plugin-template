// The geatsc compiler plugin for @your-scope/example.
//
// Pure data: it states what each name renders to. The C++ behind the names is
// in native/. GeaStack discovers this entry through the package's "geatsc.plugin"
// metadata. Apps can also opt into explicit loading with gea.compilerPlugins.

import { cpSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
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

// The header as the generated code names it. Relative, so it resolves from the
// unit's own directory. It is copied there by writeArtifacts below.
const relativeHeader = 'yournamespace/example/example.h'
const headers = fileURLToPath(new URL('./native/include/', import.meta.url))

export const examplePlugin = {
  name: 'your-scope-example',
  instantiate: () => ({
    ...inertPluginInstance,
    // Runs after the units are written, into the same --out-dir the build compiles.
    writeArtifacts: (outDir) => cpSync(headers, outDir, { recursive: true }),
    capabilities: {
      ...inertPluginInstance.capabilities,
      nativeTypes,
      nativeIncludes,
      hostConstructors,
      hostMembers,
      hostFunctions,
      hostPreambles,
      declarationModules,
      generatedSupportIncludes: [relativeHeader],
    },
  }),
}

export default examplePlugin
