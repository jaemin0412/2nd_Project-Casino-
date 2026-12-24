<script setup>
defineProps({ language: { type: String, required: true } });
</script>

<template>
  <svg class="flag" viewBox="0 0 60 40" aria-hidden="true">
    <template v-if="language === 'ko'">
      <rect width="60" height="40" fill="#fff"/>
      <g transform="translate(30 20) rotate(34)">
        <path fill="#cd2e3a" d="M-10 0a10 10 0 1 1 20 0a5 5 0 0 0-10 0a5 5 0 0 1-10 0"/>
        <path fill="#0047a0" d="M10 0a10 10 0 1 1-20 0a5 5 0 0 0 10 0a5 5 0 0 1 10 0"/>
      </g>
      <g fill="none" stroke="#141414" stroke-width="1.7">
        <path transform="translate(14 9) rotate(-56)" d="M-5-3H5M-5 0H5M-5 3H5"/>
        <path transform="translate(46 31) rotate(-56)" d="M-5-3H-1M1-3H5M-5 0H-1M1 0H5M-5 3H-1M1 3H5"/>
        <path transform="translate(46 9) rotate(56)" d="M-5-3H-1M1-3H5M-5 0H5M-5 3H-1M1 3H5"/>
        <path transform="translate(14 31) rotate(56)" d="M-5-3H5M-5 0H-1M1 0H5M-5 3H5"/>
      </g>
    </template>
    <template v-else-if="language === 'en'">
      <rect width="60" height="40" fill="#fff"/>
      <path d="M0 1.54H60M0 7.69H60M0 13.85H60M0 20H60M0 26.15H60M0 32.31H60M0 38.46H60" stroke="#b31942" stroke-width="3.08"/>
      <rect width="25" height="21.54" fill="#0a3161"/>
      <g fill="#fff">
        <template v-for="row in 9" :key="row">
          <circle v-for="column in (row % 2 ? 6 : 5)" :key="column"
            :cx="(column - 1) * 4.1 + (row % 2 ? 2.2 : 4.25)" :cy="row * 2.15" r=".67"/>
        </template>
      </g>
    </template>
    <template v-else-if="language === 'ja'">
      <rect width="60" height="40" fill="#fff"/>
      <circle cx="30" cy="20" r="12" fill="#bc002d"/>
    </template>
    <template v-else>
      <rect width="60" height="40" fill="#de2910"/>
      <path fill="#ffde00" d="M10 4l1.41 4.06 4.3.09-3.43 2.6 1.24 4.1L10 12.4l-3.52 2.45 1.24-4.1-3.43-2.6 4.3-.09z"/>
      <g fill="#ffde00">
        <path v-for="[x, y, angle] in [[20, 4, -120], [24, 8, -95], [24, 14, -70], [20, 18, -45]]" :key="y"
          :transform="`translate(${x} ${y}) rotate(${angle})`"
          d="M0-2l.47 1.35 1.43.03-1.14.87.41 1.37L0 .8l-1.17.82.41-1.37-1.14-.87 1.43-.03z"/>
      </g>
    </template>
  </svg>
</template>
