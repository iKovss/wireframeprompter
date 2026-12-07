import { resolve } from 'node:path'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { createWireFramePrompterMcpServer } from './server'
import { ProposalStore } from './store'

const workspace = (process.env.WIREFRAMEPROMPTER_WORKSPACE ?? process.env.<legacy-env-var>)?.trim()
if (!workspace) {
  console.error('WireFramePrompter MCP: задайте WIREFRAMEPROMPTER_WORKSPACE — абсолютный путь к папке проекта.')
  process.exit(1)
}

const store = new ProposalStore(resolve(workspace))
try {
  serveStdio(() => createWireFramePrompterMcpServer(store))
} catch (error) {
  console.error('WireFramePrompter MCP:', error)
  process.exit(1)
}
