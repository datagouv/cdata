<template>
  <div
    v-if="edit"
    class="bg-white border rounded-lg overflow-hidden"
  >
    <MarkdownEditor
      :id="`markdown-bloc-${bloc.id}`"
      :heading-levels="3"
      :min-heading="2"
      :value="bloc.content"
      @change="bloc.content = $event"
    />
  </div>
  <div
    v-else
    class="max-w-4xl"
  >
    <!-- The headings of a page bloc are those of the page, larger than in a description. -->
    <MarkdownViewer
      class="[&_h2]:text-3xl [&_h2]:leading-9 [&_h3]:text-2xl [&_h3]:leading-8"
      :class="{ '[--markdown-color:var(--color-white)] [--markdown-muted-color:rgb(255_255_255/0.8)] [--markdown-accent-color:var(--color-white)]': sectionColor }"
      :content="bloc.content"
      :id-prefix="bloc.id"
      :min-heading="2"
      size="md"
      :follow-links="followLinks"
    />
  </div>
</template>

<script setup lang="ts">
import { MarkdownViewer } from '@datagouv/components-next'
import MarkdownEditor from '~/components/MarkdownEditor/MarkdownEditor.vue'
import type { MarkdownBloc } from '~/types/pages'
import { FOLLOW_LINKS, SECTION_COLOR } from '~/utils/blocs'

defineProps<{
  edit: boolean
}>()

const bloc = defineModel<MarkdownBloc>({ required: true })

// On a colored section, the text is white, the secondary text (quotes, notes) a little less. The
// code blocks and tables keep their white box and dark text.
const sectionColor = inject(SECTION_COLOR, ref(null))

const followLinks = inject(FOLLOW_LINKS, false)
</script>
