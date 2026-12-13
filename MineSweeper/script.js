'use strict';

(function() {
    let appDiv = document.querySelector('.minesweeper');
    let mapDiv = appDiv?.querySelector('.minesweeper__map .map');
    let resultDiv = appDiv?.querySelector('.minesweeper__result')

    let width = 12;
    let height = 12;
    let mineCount = 20;
    
    let gameStarted = false;
    let gameStopped = false;
    let keyboardMode = false;
    let openedCount = 0;
    
    let cursorX = 0;
    let cursorY = 0;

    let flagsDiv = appDiv?.querySelector('.minesweeper__flags');
    let flags = 0;

    function updateFlagsCounter() {
        if (flagsDiv) {
            flagsDiv.textContent = mineCount - flags;
        }
    }

    updateFlagsCounter();

    function emitGameEvent(eventName, detail = {}) {
        if (!appDiv) return;
        appDiv.dispatchEvent(new CustomEvent(eventName, {
            detail,
            bubbles: true
        }));
    }

    function revealCellValue(cell, x, y) {
        openedCount++;
        if (numberMap[y][x]) {
            cell.textContent = numberMap[y][x];
        } else {
            openNeighbours(x, y);
        }

        if (!gameStopped && openedCount === (width * height - mineCount)) {
            emitGameEvent('mine.end', { result: 'win' });
        }
    }

    appDiv?.addEventListener('mine.start', e => {
        const { x, y } = e.detail;
        placeMines(x, y);
        gameStarted = true;
    });

    appDiv?.addEventListener('mine.step', e => {
        const { x, y } = e.detail;
        const cell = cells[y]?.[x];
        if (!cell) return;
        revealCellValue(cell, x, y);
    });

    appDiv?.addEventListener('mine.end', e => {
        if (gameStopped) return;
        gameStopped = true;

        const { result, x, y } = e.detail;
        openAllMines();
        mapDiv.classList.add('map--ended');

        if (result === 'lose') {
            cells[y]?.[x]?.classList.add('map__cell--mined', 'map__cell--self-mined');
            resultDiv?.classList.add('minesweeper__result--lose');
        } else if (result === 'win') {
            resultDiv?.classList.add('minesweeper__result--win');
        }
    });

    mapDiv.style.setProperty('--width', width);

    mapDiv.addEventListener('click', e => {
        keyboardMode = false;
        clearCursor();

        if (gameStopped) {
            return;
        }

        if (e.target && e.target.classList.contains('map__cell')) {
            let cell = e.target;
            openCell(cell);
            cursorX = cell.x;
            cursorY = cell.y;
        }        
    });

    mapDiv.addEventListener('contextmenu', e => {
        e.preventDefault();

        keyboardMode = false;
        clearCursor();

        if (gameStopped) {
            return;
        }

        if (e.target && e.target.classList.contains('map__cell')) {
            let cell = e.target;
            toggleFlag(cell);
            cursorX = cell.x;
            cursorY = cell.y;
        }
    });

    function toggleFlag(cell) {
        if (cell.classList.contains('map__cell--open')) {
            return;
        }
        let isFlagged = cell.classList.toggle('map__cell--flagged');
        flags += isFlagged ? 1 : -1;
        updateFlagsCounter();
    }

    function openCell(cell, autoopen) {
        if (!autoopen && cell.classList.contains('map__cell--flagged')) return;
        if (autoopen && cell.classList.contains('map__cell--flagged')) {
            cell.classList.remove('map__cell--flagged');
            flags--;
            updateFlagsCounter();
        }
        if (!cell.classList.contains('map__cell--open')) {
            cell.classList.add('map__cell--open');
            if (!autoopen && !gameStarted) {
                emitGameEvent('mine.start', { x: cell.x, y: cell.y });
            }
            if (mineMap[cell.y][cell.x]) {
                if (autoopen) return;
                emitGameEvent('mine.end', { result: 'lose', x: cell.x, y: cell.y });
                return;
            }
            if (!autoopen) {
                emitGameEvent('mine.step', { x: cell.x, y: cell.y });
            } else {
                revealCellValue(cell, cell.x, cell.y);
            }
        }
    }

    function openNeighbours(x, y) {
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (!dx && !dy) continue;
                
                if (cells[y + dy] && cells[y + dy][x + dx] && !mineMap[y + dy][x + dx]) {
                    let cell = cells[y + dy][x + dx];
                    openCell(cell, true)
                }
            }
        }
    }

    let cells = [];
    let mineMap = [];
    let numberMap = [];

    for (let y = 0; y < height; y++) {
        let row = [];
        mineMap[y] = [];
        numberMap[y] = [];
        for (let x = 0; x < width; x++) {
            let cell = document.createElement('div');
            cell.classList.add('map__cell');
            cell.x = x;
            cell.y = y;
            mineMap[y][x] = 0;

            mapDiv.append(cell);

            row.push(cell);
        }
        cells.push(row);
    }

    function placeMines(notX, notY) {
        let currentMineCount = 0;
        while (currentMineCount < mineCount) {
            let x = Math.floor(Math.random() * width);
            let y = Math.floor(Math.random() * height);

            if (x === notX && y === notY) {
                continue;
            }
        
            if (!mineMap[y][x]) {
                mineMap[y][x] = 1;
                currentMineCount++;
            }
        }
        calcNumbers();
    }

    function calcNumbers() {
        cells.forEach(row => {
            row.forEach(cell => {
                let n = 0;
                for (let dx = -1; dx <= 1; dx++) {
                    for (let dy = -1; dy <= 1; dy++) {
                        if (dx === 0 && dy === 0) continue;
                        if (mineMap[cell.y + dy] && mineMap[cell.y + dy][cell.x + dx]) n++;
                    }
                }
                numberMap[cell.y][cell.x] = n;
            });
        });
    }

    function openAllMines() {
        mineMap.forEach((row, y) => {
            row.forEach((mine, x) => {
                if (mine) {
                    let cell = cells[y][x];
                    cell.classList.add('map__cell--mined');
                }
            });
        });
    }

    function clearCursor() {
        cells.forEach(row => {
            row.forEach(cell => {
                cell.classList.remove('map__cell--active');
            });
        });
    }

    function lightCursor() {
        clearCursor()
        if (keyboardMode) {
            cells[cursorY]?.[cursorX]?.classList.add('map__cell--active');
        }
    }

    function moveCursor(dx, dy) {
        let nextX = cursorX + dx;
        let nextY = cursorY + dy;

        if (nextX >= 0 && nextX < width && nextY >= 0 && nextY < height) {
            cursorX = nextX;
            cursorY = nextY;
            keyboardMode = true;
            lightCursor();
        }
    }

    document.addEventListener('keydown', e => {
        if (gameStopped) {
            return;
        }

        if (e.key === 'ArrowUp') {
            e.preventDefault();
            moveCursor(0, -1);
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            moveCursor(0, 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            moveCursor(-1, 0);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            moveCursor(1, 0);
        } else if ((e.code === 'Space' || e.key === 'Enter') && e.ctrlKey) {
            e.preventDefault();
            keyboardMode = true;
            lightCursor();
            let cell = cells[cursorY]?.[cursorX];
            if (cell) {
                toggleFlag(cell);
            }
        } else if (e.code === 'Space' || e.key === 'Enter') {
            e.preventDefault();
            keyboardMode = true;
            lightCursor();
            let cell = cells[cursorY]?.[cursorX];
            if (cell) {
                openCell(cell);
            }
        }
    });

    let restartBtn = appDiv?.querySelector('.minesweeper__restart');

    function resetGame() {
        gameStarted = false;
        gameStopped = false;
        keyboardMode = false;
        openedCount = 0;
        cursorX = 0;
        cursorY = 0;
        flags = 0;
        updateFlagsCounter();

        mapDiv.classList.remove('map--ended');
        resultDiv?.classList.remove('minesweeper__result--win', 'minesweeper__result--lose');

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                mineMap[y][x] = 0;
                numberMap[y][x] = 0;

                let cell = cells[y][x];
                cell.classList.remove(
                    'map__cell--open',
                    'map__cell--mined',
                    'map__cell--self-mined',
                    'map__cell--flagged',
                    'map__cell--active'
                );
                cell.textContent = '';
            }
        }
    }

    restartBtn?.addEventListener('click', resetGame);
})();
