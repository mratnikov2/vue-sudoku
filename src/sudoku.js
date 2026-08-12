// Проверка, можно ли поставить число в указанную ячейку
function isValid(board, row, col, num) {
  for (let i = 0; i < 9; i++) {
    if (i !== col && board[row][i] === num) {
      return false;
    }
    if (i !== row && board[i][col] === num) {
      return false;
    }
    const boxRow = Math.floor(row / 3) * 3 + Math.floor(i / 3);
    const boxCol = Math.floor(col / 3) * 3 + (i % 3);
    if ((boxRow !== row || boxCol !== col) && board[boxRow][boxCol] === num) {
      return false;
    }
  }
  return true;
}

// Рекурсивный генератор полного заполненного поля (Backtracking)
function fillBoard(board, row = 0, col = 0) {
  if (row === 9) {
    return true;
  }
  if (col === 9) {
    return fillBoard(board, row + 1, 0);
  }
  if (board[row][col] !== 0) {
    return fillBoard(board, row, col + 1);
  }
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  for (let num of nums) {
    if (isValid(board, row, col, num)) {
      board[row][col] = num;
      if (fillBoard(board, row, col + 1)) {
        return true;
      }
      board[row][col] = 0;
    }
  }
  return false;
}

// Функция подсчета возможных решений
function countSolutions(board) {
  let count = 0;
  function solve() {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (board[row][col] === 0) {
          for (let num = 1; num <= 9; num++) {
            if (isValid(board, row, col, num)) {
              board[row][col] = num;
              solve();
              board[row][col] = 0;
              if (count > 1) return;
            }
          }
          return;
        }
      }
    }
    count++;
  }
  solve();
  return count;
}

// Функция для случайного перемешивания массива
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// Главная функция генерации судоку (создает полное поле и убирает часть цифр)
export function generateSudoku(difficulty = 40) {
  const board = Array(9).fill(0).map(() => Array(9).fill(0));
  fillBoard(board);
  const solution = board.map(row => [...row]);
  const puzzle = board.map(row => [...row]);
  const positions = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      positions.push({ r, c });
    }
  }
  shuffle(positions);
  let removed = 0;
  for (let pos of positions) {
    if (removed >= difficulty) break; // Достигли нужной сложности
    const { r, c } = pos;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;
    const puzzleCopy = puzzle.map(row => [...row]);   
    if (countSolutions(puzzleCopy) !== 1) {
      puzzle[r][c] = backup;
    } else {
      removed++;
    }
  }
  return { puzzle, solution };
}

// Функция проверки текущего состояния доски 
export function checkSudoku(board) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      const num = board[row][col];
      if (num === 0) {
        return { solved: false, message: "Головоломка еще не заполнена до конца." };
      }
      if (!isValid(board, row, col, num)) {
        return { solved: false, message: `Ошибка в строке ${row + 1}, столбце ${col + 1}!` };
      }
    }
  }
  return { solved: true, message: "Поздравляем! Судоку решено абсолютно верно!" };
}
