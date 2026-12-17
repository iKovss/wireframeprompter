import { McpServer } from '@modelcontextprotocol/server';
import { proposalSummary } from './presentation';
import { registerProposalTools } from './proposalTools';
import { registerReviewTools } from './reviewTools';
import type { ProposalStore } from './store';

export function createWireFramePrompterMcpServer(
  store: ProposalStore,
): McpServer {
  const server = new McpServer(
    { name: 'wireframeprompter-layout-proposals', version: '0.1.0' },
    {
      instructions: [
        'Создавайте один или несколько LayoutProposal до реализации интерфейса в коде.',
        'Используйте compare_layout_proposals для сравнения и present_layout_proposals для показа пользователю.',
        'Не генерируйте production-код по варианту, пока get_layout_review не вернёт статус accepted.',
        'Финальную геометрию и промпт получайте через prepare_layout_implementation.',
      ].join(' '),
    },
  );

  registerProposalTools(server, store);
  registerReviewTools(server, store);

  server.registerResource(
    'layout-proposals',
    'wireframeprompter://proposals',
    {
      title: 'Предложения макетов WireFramePrompter',
      description:
        'JSON-список предложений и решений пользователя в текущем workspace.',
      mimeType: 'application/json',
    },
    async () => {
      const proposals = (await store.list()).map(proposalSummary);
      return {
        contents: [
          {
            uri: 'wireframeprompter://proposals',
            mimeType: 'application/json',
            text: JSON.stringify({ proposals }, null, 2),
          },
        ],
      };
    },
  );

  return server;
}
