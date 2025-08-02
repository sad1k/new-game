import Phaser from 'phaser';

export default class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        this.player = null;
        this.cursors = null;
        this.wasd = null;
        this.playerSpeed = 160;
        this.lastDirection = 'down';
    }

    preload() {
        this.load.spritesheet('grass_tileset', 'Tilesets/Grass.png', {
            frameWidth: 16,
            frameHeight: 16
        });
        
        this.load.spritesheet('hills_tileset', 'Tilesets/Hills.png', {
            frameWidth: 16,
            frameHeight: 16
        });
        
        this.load.spritesheet('water_tileset', 'Tilesets/Water.png', {
            frameWidth: 16,
            frameHeight: 16
        });
        
        this.load.spritesheet('tilled_dirt_tileset', 'Tilesets/Tilled_Dirt.png', {
            frameWidth: 16,
            frameHeight: 16
        });
        
        this.load.spritesheet('character', 'Characters/Basic Charakter Spritesheet.png', {
            frameWidth: 48,
            frameHeight: 48
        });
        
        this.load.spritesheet('character_actions', 'Characters/Basic Charakter Actions.png', {
            frameWidth: 48,
            frameHeight: 48
        });

        this.mapType = 'autotile';
        this.tileSize = 32;
        this.worldWidth = 32;
        this.worldHeight = 24;
        this.mapData = [];
    }

    create() {
        this.createWorld();
        this.createPlayer();
        this.createAnimations();
        this.setupControls();
        this.setupCamera();
        this.createUI();
    }

    createWorld() {
        this.clearWorld();
        this.initializeBitmaskMapping();
        
        switch(this.mapType) {
            case 'simple':
                this.createGrassMap();
                break;
            case 'random':
                this.createRandomGrassMap();
                break;
            case 'paths':
                this.createGrassMapWithPaths();
                break;
            case 'clusters':
                this.createGrassMapWithClusters();
                break;
            case 'autotile':
                this.createAutotiledMap();
                break;
            case 'mixed':
                this.createMixedAutotiledMap();
                break;
            case 'tilemap':
                this.createTilemapGrassMap();
                break;
            default:
                this.createAutotiledMap();
        }
    }

    clearWorld() {
        if (this.worldTiles) {
            this.worldTiles.destroy();
        }
        if (this.map) {
            this.map.destroy();
        }
    }

    initializeBitmaskMapping() {
        this.bitmaskToTile = {
            2: 0,    // только сверху
            8: 1,    // только слева  
            10: 2,   // сверху и слева
            11: 3,   // сверху, слева и справа
            16: 4,   // только справа
            18: 5,   // сверху и справа
            22: 6,   // сверху, слева, справа
            24: 7,   // слева и справа
            26: 8,   // сверху, слева, справа
            27: 9,   // сверху, слева, справа, снизу-слева
            30: 10,  // полный крест без снизу
            31: 11,  // полный крест
            64: 12,  // только снизу
            66: 13,  // сверху и снизу
            72: 14,  // слева и снизу
            74: 15,  // сверху, слева, снизу
            75: 16,  // сверху, слева, снизу, справа-сверху
            80: 17,  // справа и снизу
            82: 18,  // сверху, справа, снизу
            86: 19,  // сверху, слева, справа, снизу
            88: 20,  // слева, справа, снизу
            90: 21,  // все кроме диагоналей
            91: 22,  // с диагональю снизу-слева
            94: 23,  // с диагональю снизу-справа
            95: 24,  // с обеими нижними диагоналями
            104: 25, // слева, справа, снизу с диагональю
            106: 26, // сверху, слева, справа, снизу с диагональю
            107: 27, // полный с диагональю слева-снизу
            110: 28, // полный с диагональю справа-снизу
            111: 29, // полный с нижними диагоналями
            218: 30, // сложная конфигурация
            219: 31, // сложная конфигурация
            222: 32, // сложная конфигурация
            223: 33, // сложная конфигурация
            248: 34, // сложная конфигурация
            250: 35, // сложная конфигурация
            251: 36, // сложная конфигурация
            254: 37, // сложная конфигурация
            255: 38, // все соседи
            0: 39,   // изолированный тайл
            1: 40,   // только диагональ сверху-слева
            4: 41,   // только диагональ сверху-справа
            32: 42,  // только диагональ снизу-слева
            128: 43, // только диагональ снизу-справа
            5: 44,   // диагонали сверху
            33: 45,  // диагонали слева
            160: 46  // диагонали снизу
        };
    }

    getBitmask(x, y, mapData, tileType) {
        let mask = 0;
        
        const directions = [
            {dx: -1, dy: -1, bit: 1},   // сверху-слева
            {dx: 0, dy: -1, bit: 2},    // сверху
            {dx: 1, dy: -1, bit: 4},    // сверху-справа
            {dx: -1, dy: 0, bit: 8},    // слева
            {dx: 1, dy: 0, bit: 16},    // справа
            {dx: -1, dy: 1, bit: 32},   // снизу-слева
            {dx: 0, dy: 1, bit: 64},    // снизу
            {dx: 1, dy: 1, bit: 128}    // снизу-справа
        ];
        
        for (let dir of directions) {
            const nx = x + dir.dx;
            const ny = y + dir.dy;
            
            if (nx >= 0 && nx < this.worldWidth && ny >= 0 && ny < this.worldHeight) {
                if (mapData[ny] && mapData[ny][nx] === tileType) {
                    mask |= dir.bit;
                }
            }
        }
        
        return mask;
    }

    getTileIndex(bitmask) {
        return this.bitmaskToTile[bitmask] || 39;
    }

    createGrassMap() {
        this.worldTiles = this.add.group();

        for (let x = 0; x < this.worldWidth; x++) {
            for (let y = 0; y < this.worldHeight; y++) {
                const tile = this.add.image(x * this.tileSize, y * this.tileSize, 'grass_tileset', 39);
                tile.setOrigin(0, 0);
                tile.setDisplaySize(this.tileSize, this.tileSize);
                this.worldTiles.add(tile);
            }
        }
    }

    createRandomGrassMap() {
        this.worldTiles = this.add.group();

        for (let x = 0; x < this.worldWidth; x++) {
            for (let y = 0; y < this.worldHeight; y++) {
                const tilesetKey = Math.random() < 0.85 ? 'grass_tileset' : 'hills_tileset';
                const tile = this.add.image(x * this.tileSize, y * this.tileSize, tilesetKey, 39);
                tile.setOrigin(0, 0);
                tile.setDisplaySize(this.tileSize, this.tileSize);
                this.worldTiles.add(tile);
            }
        }
    }

    createGrassMapWithPaths() {
        this.worldTiles = this.add.group();

        for (let x = 0; x < this.worldWidth; x++) {
            for (let y = 0; y < this.worldHeight; y++) {
                let tilesetKey = 'grass_tileset';
                
                if (x === 16 || y === 12) {
                    tilesetKey = 'tilled_dirt_tileset';
                }
                
                const tile = this.add.image(x * this.tileSize, y * this.tileSize, tilesetKey, 39);
                tile.setOrigin(0, 0);
                tile.setDisplaySize(this.tileSize, this.tileSize);
                this.worldTiles.add(tile);
            }
        }
    }

    createGrassMapWithClusters() {
        this.worldTiles = this.add.group();

        for (let x = 0; x < this.worldWidth; x++) {
            for (let y = 0; y < this.worldHeight; y++) {
                let tilesetKey = 'grass_tileset';
                
                if ((x >= 5 && x <= 10 && y >= 5 && y <= 8) ||
                    (x >= 20 && x <= 25 && y >= 15 && y <= 18)) {
                    tilesetKey = 'hills_tileset';
                }
                
                const tile = this.add.image(x * this.tileSize, y * this.tileSize, tilesetKey, 39);
                tile.setOrigin(0, 0);
                tile.setDisplaySize(this.tileSize, this.tileSize);
                this.worldTiles.add(tile);
            }
        }
    }

    createTilemapGrassMap() {
        const mapData = [];
        for (let y = 0; y < this.worldHeight; y++) {
            const row = [];
            for (let x = 0; x < this.worldWidth; x++) {
                if (Math.random() < 0.05) {
                    row.push(1);
                } else {
                    row.push(0);
                }
            }
            mapData.push(row);
        }
        
        this.map = this.make.tilemap({
            data: mapData,
            tileWidth: this.tileSize,
            tileHeight: this.tileSize
        });
        
        const tiles = this.map.addTilesetImage('grass_tileset');
        const grassLayer = this.map.createLayer(0, tiles, 0, 0);
        grassLayer.setCollision([1]);
    }

    createAutotiledMap() {
        this.worldTiles = this.add.group();
        
        this.mapData = [];
        for (let y = 0; y < this.worldHeight; y++) {
            this.mapData[y] = [];
            for (let x = 0; x < this.worldWidth; x++) {
                let tileType = 'grass';
                
                if (y < 5 || y > this.worldHeight - 6) {
                    tileType = 'water';
                } else if ((x > 8 && x < 24 && y > 8 && y < 16)) {
                    tileType = 'dirt';
                } else if (Math.random() < 0.1) {
                    tileType = 'hills';
                }
                
                this.mapData[y][x] = tileType;
            }
        }
        
        for (let y = 0; y < this.worldHeight; y++) {
            for (let x = 0; x < this.worldWidth; x++) {
                const tileType = this.mapData[y][x];
                const bitmask = this.getBitmask(x, y, this.mapData, tileType);
                const tileIndex = this.getTileIndex(bitmask);
                
                let tilesetKey = 'grass_tileset';
                if (tileType === 'water') tilesetKey = 'water_tileset';
                else if (tileType === 'dirt') tilesetKey = 'tilled_dirt_tileset';
                else if (tileType === 'hills') tilesetKey = 'hills_tileset';
                
                const tile = this.add.image(x * this.tileSize, y * this.tileSize, tilesetKey, tileIndex);
                tile.setOrigin(0, 0);
                tile.setDisplaySize(this.tileSize, this.tileSize);
                this.worldTiles.add(tile);
            }
        }
    }

    createMixedAutotiledMap() {
        this.worldTiles = this.add.group();
        
        this.mapData = [];
        for (let y = 0; y < this.worldHeight; y++) {
            this.mapData[y] = [];
            for (let x = 0; x < this.worldWidth; x++) {
                let tileType = 'grass';
                
                const distFromCenter = Math.sqrt((x - this.worldWidth/2)**2 + (y - this.worldHeight/2)**2);
                
                if (distFromCenter > 12) {
                    tileType = 'water';
                } else if (distFromCenter > 8) {
                    tileType = Math.random() < 0.6 ? 'hills' : 'grass';
                } else if (distFromCenter < 4) {
                    tileType = 'dirt';
                }
                
                this.mapData[y][x] = tileType;
            }
        }
        
        for (let y = 0; y < this.worldHeight; y++) {
            for (let x = 0; x < this.worldWidth; x++) {
                const tileType = this.mapData[y][x];
                const bitmask = this.getBitmask(x, y, this.mapData, tileType);
                const tileIndex = this.getTileIndex(bitmask);
                
                let tilesetKey = 'grass_tileset';
                if (tileType === 'water') tilesetKey = 'water_tileset';
                else if (tileType === 'dirt') tilesetKey = 'tilled_dirt_tileset';
                else if (tileType === 'hills') tilesetKey = 'hills_tileset';
                
                const tile = this.add.image(x * this.tileSize, y * this.tileSize, tilesetKey, tileIndex);
                tile.setOrigin(0, 0);
                tile.setDisplaySize(this.tileSize, this.tileSize);
                this.worldTiles.add(tile);
            }
        }
    }

    createUI() {
        this.mapTypeText = this.add.text(10, 10, `Map Type: ${this.mapType}`, {
            fontSize: '16px',
            fill: '#000000',
            backgroundColor: '#ffffff',
            padding: { x: 5, y: 5 }
        }).setScrollFactor(0).setDepth(100);
        
        this.add.text(10, 40, 'Press SPACE to switch map type', {
            fontSize: '14px',
            fill: '#000000',
            backgroundColor: '#ffffff',
            padding: { x: 5, y: 3 }
        }).setScrollFactor(0).setDepth(100);
    }

    switchMapType() {
        const mapTypes = ['autotile', 'mixed', 'simple', 'random', 'paths', 'clusters', 'tilemap'];
        const currentIndex = mapTypes.indexOf(this.mapType);
        const nextIndex = (currentIndex + 1) % mapTypes.length;
        this.mapType = mapTypes[nextIndex];
        
        this.mapTypeText.setText(`Map Type: ${this.mapType}`);
        this.createWorld();
    }

    createPlayer() {

        this.player = this.physics.add.sprite(400, 300, 'character');
        this.player.setCollideWorldBounds(true);
        this.player.setScale(1.5);
        
        this.physics.world.setBounds(0, 0, this.worldWidth * this.tileSize, this.worldHeight * this.tileSize);
    }

    createAnimations() {
        this.anims.create({
            key: 'idle_down',
            frames: this.anims.generateFrameNumbers('character', { start: 0, end: 0 }),
            frameRate: 1,
            repeat: -1
        });

        this.anims.create({
            key: 'walk_down',
            frames: this.anims.generateFrameNumbers('character', { start: 0, end: 3 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'walk_up',
            frames: this.anims.generateFrameNumbers('character', { start: 4, end: 7 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'walk_left',
            frames: this.anims.generateFrameNumbers('character', { start: 8, end: 11 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'walk_right',
            frames: this.anims.generateFrameNumbers('character', { start: 12, end: 15 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'idle_up',
            frames: this.anims.generateFrameNumbers('character', { start: 4, end: 4 }),
            frameRate: 1,
            repeat: -1
        });

        this.anims.create({
            key: 'idle_left',
            frames: this.anims.generateFrameNumbers('character', { start: 8, end: 8 }),
            frameRate: 1,
            repeat: -1
        });

        this.anims.create({
            key: 'idle_right',
            frames: this.anims.generateFrameNumbers('character', { start: 12, end: 12 }),
            frameRate: 1,
            repeat: -1
        });
    }

    setupControls() {
        this.cursors = this.input.keyboard.createCursorKeys();
        
        this.wasd = this.input.keyboard.addKeys('W,S,A,D');
        
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        
        this.spaceKey.on('down', () => {
            this.switchMapType();
        });
    }

    setupCamera() {
        this.cameras.main.startFollow(this.player);
        this.cameras.main.setZoom(1);
    }

    update() {
        this.handlePlayerMovement();
    }

    handlePlayerMovement() {
        const left = this.cursors.left.isDown || this.wasd.A.isDown;
        const right = this.cursors.right.isDown || this.wasd.D.isDown;
        const up = this.cursors.up.isDown || this.wasd.W.isDown;
        const down = this.cursors.down.isDown || this.wasd.S.isDown;

        let velocityX = 0;
        let velocityY = 0;
        let currentAnimation = null;



        if (left && up) {
            velocityX = -this.playerSpeed * 0.7;
            velocityY = -this.playerSpeed * 0.7;
            currentAnimation = 'walk_left';
            this.lastDirection = 'left';
        } else if (left && down) {
            velocityX = -this.playerSpeed * 0.7;
            velocityY = this.playerSpeed * 0.7;
            currentAnimation = 'walk_left';
            this.lastDirection = 'left';
        } else if (right && up) {
            velocityX = this.playerSpeed * 0.7;
            velocityY = -this.playerSpeed * 0.7;
            currentAnimation = 'walk_right';
            this.lastDirection = 'right';
        } else if (right && down) {
            velocityX = this.playerSpeed * 0.7;
            velocityY = this.playerSpeed * 0.7;
            currentAnimation = 'walk_right';
            this.lastDirection = 'right';
        } else if (left) {
            velocityX = -this.playerSpeed;
            currentAnimation = 'walk_left';
            this.lastDirection = 'left';
        } else if (right) {
            velocityX = this.playerSpeed;
            currentAnimation = 'walk_right';
            this.lastDirection = 'right';
        } else if (up) {
            velocityY = -this.playerSpeed;
            currentAnimation = 'walk_up';
            this.lastDirection = 'up';
        } else if (down) {
            velocityY = this.playerSpeed;
            currentAnimation = 'walk_down';
            this.lastDirection = 'down';
        } else {
            const idleDirection = this.lastDirection || 'down';
            currentAnimation = `idle_${idleDirection}`;
        }

        this.player.setVelocity(velocityX, velocityY);
        
        if (currentAnimation) {
            this.player.anims.play(currentAnimation, true);
        }
    }
}