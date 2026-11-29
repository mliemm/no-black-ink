import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { transformSync } from '@babel/core'
import reactCompiler from 'babel-plugin-react-compiler'

const root = join(import.meta.dirname, '..')

const sourceFiles = readdirSync(join(root, 'src'), { recursive: true })
  .map(String)
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
  .map((file) => join('src', file))

// The compiler memoizes a component only when it can prove the code follows
// React's rules. Anything it cannot prove makes it skip the whole function
// without a build error, so the file still builds, just unmemoized. Compile
// every file here and fail on any diagnostic.
describe('React Compiler coverage', () => {
  for (const file of sourceFiles) {
    it(`compiles ${file}`, () => {
      const diagnostics: string[] = []
      try {
        transformSync(readFileSync(join(root, file), 'utf8'), {
          filename: file,
          babelrc: false,
          configFile: false,
          parserOpts: { plugins: ['typescript', 'jsx'] },
          plugins: [
            [
              reactCompiler,
              {
                logger: {
                  logEvent: (_filename, event) => {
                    if (event.kind === 'CompileSkip') diagnostics.push(event.reason)
                    if (event.kind === 'CompileError') diagnostics.push(String(event.detail))
                    if (event.kind === 'CompileDiagnostic') diagnostics.push(String(event.detail))
                    if (event.kind === 'PipelineError') diagnostics.push(String(event.detail))
                  },
                },
              },
            ],
          ],
        })
      } catch (error) {
        diagnostics.push(error instanceof Error ? error.message : String(error))
      }
      assert.deepEqual(diagnostics, [])
    })
  }
})
