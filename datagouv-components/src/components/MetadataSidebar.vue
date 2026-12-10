<template>
  <!-- The side column of an object page (dataset, API, reuse): its blocks are 16 px apart, and
       min-w-0 lets a long technical value truncate instead of widening the column. -->
  <aside class="flex w-full min-w-0 flex-col gap-4">
    <slot />
  </aside>
</template>
