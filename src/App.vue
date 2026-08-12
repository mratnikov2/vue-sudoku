<script setup>
// === 1. ИМПОРТЫ ===
import { ref, onMounted, computed } from 'vue'
import { generateSudoku } from './sudoku.js'
import './sudoku.css'

// === 2. КОНСТАНТЫ И НАСТРОЙКИ ===
const difficulties = [
  { name: 'Легкая', empty: 30 },
  { name: 'Средняя', empty: 40 },
  { name: 'Сложная', empty: 50 },
  { name: 'Эксперт', empty: 58 }
]

// === 3. СОСТОЯНИЕ (ПЕРЕМЕННЫЕ) ===
const currentDifficultyIndex = ref(1) // По умолчанию "Средняя"
const board = ref([])
const initialBoard = ref([])
const selectedCell = ref(null)
const statusMessage = ref('')

// Переменные для заметок
const isNotesMode = ref(false) 
const notes = ref([]) 

// Визуальные эффекты и статистика
const flashingCells = ref(new Set())
const winCount = ref(parseInt(localStorage.getItem('sudokuWins')) || 0)

// Таймер
const seconds = ref(0)
let timerInterval = null

// === 4. ВЫЧИСЛЯЕМЫЕ СВОЙСТВА ===
const formattedTime = computed(() => {
  const m = Math.floor(seconds.value / 60).toString().padStart(2, '0')
  const s = (seconds.value % 60).toString().padStart(2, '0')
  return `${m}:${s}`
})

// === 5. ФУНКЦИИ И ЛОГИКА ===

// Переключение сложности
const toggleDifficulty = () => {
  currentDifficultyIndex.value = (currentDifficultyIndex.value + 1) % difficulties.length
}

// Запуск новой игры
const startNewGame = () => {
  const emptyCells = difficulties[currentDifficultyIndex.value].empty
  const { puzzle } = generateSudoku(emptyCells) 
  
  initialBoard.value = puzzle.map(row => [...row])
  board.value = puzzle.map(row => [...row])
  
  // Очищаем заметки при новой игре
  notes.value = Array(9).fill(null).map(() => Array(9).fill(null).map(() => []))
  
  selectedCell.value = null
  statusMessage.value = ''
  seconds.value = 0
  
  if (timerInterval) clearInterval(timerInterval)
  timerInterval = setInterval(() => {
    seconds.value++
  }, 1000)
}

// Выбор ячейки игроком
const selectCell = (rowIndex, colIndex) => {
    selectedCell.value = { row: rowIndex, col: colIndex }

}

// Проверка: можно ли поставить цифру (для заметок)
const canPlaceNumber = (row, col, num) => {
  for (let i = 0; i < 9; i++) {
    if (board.value[row][i] === num) return false 
    if (board.value[i][col] === num) return false 
  }
  const startRow = Math.floor(row / 3) * 3
  const startCol = Math.floor(col / 3) * 3
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board.value[startRow + i][startCol + j] === num) return false
    }
  }
  return true
}

// Проверка на конфликты (подсветка красным в реальном времени)
const hasConflict = (rowIndex, colIndex) => {
  const num = board.value[rowIndex][colIndex]
  if (num === 0) return false

  for (let c = 0; c < 9; c++) {
    if (c !== colIndex && board.value[rowIndex][c] === num) return true
  }
  for (let r = 0; r < 9; r++) {
    if (r !== rowIndex && board.value[r][colIndex] === num) return true
  }
  
  const boxStartRow = Math.floor(rowIndex / 3) * 3
  const boxStartCol = Math.floor(colIndex / 3) * 3
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const currentR = boxStartRow + r
      const currentC = boxStartCol + c
      if ((currentR !== rowIndex || currentC !== colIndex) && board.value[currentR][currentC] === num) {
        return true
      }
    }
  }
  return false
}

// Проверка: нужно ли подсвечивать цифру (совпадение с выбранной)
const isHighlighted = (r, c) => {
  if (!selectedCell.value) return false
  
  const selectedRow = selectedCell.value.row
  const selectedCol = selectedCell.value.col
  const selectedValue = board.value[selectedRow][selectedCol]

  // Если выбранная ячейка пустая, ничего не подсвечиваем
  if (selectedValue === 0) return false

  // Возвращаем true, если цифры совпадают (но это не сама выбранная ячейка)
  return board.value[r][c] === selectedValue && (r !== selectedRow || c !== selectedCol)
}

// Анимация успешного заполнения линии
const checkCompletions = (r, c) => {
  const cellsToFlash = []

  // Вспомогательная функция: проверяет, есть ли в массиве все цифры от 1 до 9 без нулей
  const isComplete = (nums) => {
    const s = new Set(nums)
    return s.size === 9 && !s.has(0)
  }

  // 1. Проверяем строку
  let rowHasConflict = false
  for (let i = 0; i < 9; i++) {
    if (hasConflict(r, i)) rowHasConflict = true
  }
  // Мигаем зеленым только если все 9 цифр есть И нет красных ячеек
  if (isComplete(board.value[r]) && !rowHasConflict) {
    for (let i = 0; i < 9; i++) cellsToFlash.push(`${r}-${i}`)
  }

  // 2. Проверяем столбец
  const colNums = board.value.map(row => row[c])
  let colHasConflict = false
  for (let i = 0; i < 9; i++) {
    if (hasConflict(i, c)) colHasConflict = true
  }
  if (isComplete(colNums) && !colHasConflict) {
    for (let i = 0; i < 9; i++) cellsToFlash.push(`${i}-${c}`)
  }

  // 3. Проверяем блок 3x3
  const boxStartRow = Math.floor(r / 3) * 3
  const boxStartCol = Math.floor(c / 3) * 3
  const boxNums = []
  let boxHasConflict = false

  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const currentR = boxStartRow + i
      const currentC = boxStartCol + j
      boxNums.push(board.value[currentR][currentC])
      
      if (hasConflict(currentR, currentC)) boxHasConflict = true
    }
  }
  
  if (isComplete(boxNums) && !boxHasConflict) {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        cellsToFlash.push(`${boxStartRow + i}-${boxStartCol + j}`)
      }
    }
  }

  // Если есть что подсвечивать — включаем анимацию
  if (cellsToFlash.length > 0) {
    const newSet = new Set(flashingCells.value)
    cellsToFlash.forEach(id => newSet.add(id))
    flashingCells.value = newSet

    setTimeout(() => {
      const resetSet = new Set(flashingCells.value)
      cellsToFlash.forEach(id => resetSet.delete(id))
      flashingCells.value = resetSet
    }, 600)
  }
}

// Проверка полной победы
const checkVictory = () => {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board.value[r][c] == 0) return 
    }
  }

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (hasConflict(r, c, board.value[r][c])) return 
    }
  }

  winCount.value++
  localStorage.setItem('sudokuWins', winCount.value) 
  
  if (timerInterval) clearInterval(timerInterval) 

  setTimeout(() => {
    alert(`Поздравляем! Судоку решено!\nВсего побед: ${winCount.value}`)
  }, 500)
}

// Главная функция ввода цифр
const inputNumber = (num) => {
  if (!selectedCell.value) return
  const { row, col } = selectedCell.value

  if (initialBoard.value[row][col] !== 0) return

  if (num === 0) {
    board.value[row][col] = 0
    notes.value[row][col] = []
    statusMessage.value = ''
    return
  }

  if (isNotesMode.value) {
    if (board.value[row][col] !== 0) return

    const noteIndex = notes.value[row][col].indexOf(num)
    if (noteIndex !== -1) {
      notes.value[row][col].splice(noteIndex, 1)
    } else {
      if (!canPlaceNumber(row, col, num)) {
        statusMessage.value = 'Эта цифра уже есть в линии или секторе!'
        setTimeout(() => statusMessage.value = '', 2000) 
        return
      }
      notes.value[row][col].push(num)
      notes.value[row][col].sort((a, b) => a - b)
    }
  } else {
    board.value[row][col] = num
    notes.value[row][col] = [] 
    statusMessage.value = ''
    checkCompletions(row, col)
    checkVictory()
  }
}

// === 6. ЖИЗНЕННЫЕ ЦИКЛЫ ===
onMounted(() => {
  startNewGame()
})
</script>

<template>
  <div class="sudoku-container">
    <div class="header-container">
      <h1>Sudoku</h1>

      <!-- Твой счетчик побед с иконкой -->
      <div class="win-counter">
        <img src="/person_celebrate.svg" alt="wins" class="win-icon" />
        <span>{{ winCount }}</span>
      </div>

      <div class="timer">
        <img src="/timer.svg" alt="time" class="timer-icon">
        <span>{{ formattedTime }}</span>
      </div>
    </div>
    
    <div class="grid">
      <template v-for="(row, rowIndex) in board" :key="rowIndex">
        <template v-for="(cell, colIndex) in row" :key="colIndex">
          <div 
            class="cell"
            :class="{
              'border-right': colIndex === 2 || colIndex === 5,
              'border-bottom': rowIndex === 2 || rowIndex === 5,
              'fixed-cell': initialBoard[rowIndex]?.[colIndex] !== 0,
              'user-cell': initialBoard[rowIndex]?.[colIndex] === 0 && cell !== 0,
              'cell-selected': selectedCell?.row === rowIndex && selectedCell?.col === colIndex,
              'error-cell': hasConflict(rowIndex, colIndex, cell),
              'flash-success': flashingCells.has(rowIndex + '-' + colIndex),
              'highlighted-number': isHighlighted(rowIndex, colIndex)
            }"
            @click="selectCell(rowIndex, colIndex)"
          >
            <!-- ОБНОВЛЕННАЯ ЛОГИКА ОТОБРАЖЕНИЯ ЦИФР И ЗАМЕТОК -->
            <span v-if="cell !== 0">{{ cell }}</span>
            <div v-else class="notes-grid">
              <span v-for="n in notes[rowIndex]?.[colIndex] || []" :key="n" class="note-num">{{ n }}</span>
            </div>
          </div>
        </template>
      </template>
    </div>

    <!-- Панель инструментов -->
    <div class="tools-container">
      <button class="tool-btn" title="Очистить ячейку" @click="inputNumber(0)">
        <img src="/ink_eraser.svg" alt="Eraser" class="tool-icon" />
      </button>

      <!-- кнопка перезагрузки посередине -->
      <button class="tool-btn btn-refresh" @click="startNewGame" title="Новая игра">
        <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" 
          stroke-linecap="round" stroke-linejoin="round" class="tool-icon">
          <polyline points="23 4 23 10 17 10"></polyline>
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
        </svg>
      </button>
      
      <!-- ДОБАВЛЕНА ЛОГИКА КЛИКА ДЛЯ КАРАНДАША -->
      <button 
        class="tool-btn" 
        :class="{ 'active-tool': isNotesMode }"
        title="Режим заметок"
        @click="isNotesMode = !isNotesMode"
      >
        <img src="/edit.svg" alt="Edit" class="tool-icon" />
      </button>
    </div>

    <!-- Панель с цифрами для ввода -->
    <div class="number-pad">
      <button 
        v-for="num in 9" 
        :key="num" 
        class="btn-num"
        @click="inputNumber(num)"
      >
        {{ num }}
      </button>
    </div>

   <!-- Кнопки управления -->
    <div class="action-buttons">
      <!-- Кнопка смены сложности -->
      <button class="btn-check" @click="toggleDifficulty">
        Сложность: {{ difficulties[currentDifficultyIndex].name }}
      </button>
      <button class="btn-new" @click="startNewGame">Новая игра</button>
    </div>

    <!-- Статус -->
    <div v-if="statusMessage" class="status-message">{{ statusMessage }}</div>
  </div>
</template>
