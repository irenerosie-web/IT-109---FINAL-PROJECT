const express = require('express');
const router = express.Router();

module.exports = (db) => {

    // READ: Get all Pokémon in the team
    router.get('/', async (req, res) => {
        try {
            const result = await db.query(
                'SELECT * FROM pokemon_team ORDER BY id ASC'
            );

            res.json(result.rows);
        } catch (error) {
            console.error(error.message);
            res.status(500).json({
                message: 'Failed to fetch team.'
            });
        }
    });

    // CREATE: Add a Pokémon to the team
    router.post('/', async (req, res) => {
        try {
            const {
                pokemon_id,
                name,
                nickname,
                image,
                types,
                height,
                weight,
                notes
            } = req.body;

            if (
                !Number.isInteger(Number(pokemon_id)) ||
                !name?.trim() ||
                !nickname?.trim() ||
                !Array.isArray(types)
            ) {
                return res.status(400).json({
                    message: 'Please provide valid Pokémon details, nickname, and types.'
                });
            }

            const result = await db.query(
                `INSERT INTO pokemon_team
                (pokemon_id, name, nickname, image, types, height, weight, notes)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                RETURNING *`,
                [
                    Number(pokemon_id),
                    name.trim(),
                    nickname.trim(),
                    image || null,
                    types,
                    height ?? null,
                    weight ?? null,
                    notes || null
                ]
            );

            res.status(201).json({
                message: 'Pokémon added to team successfully.',
                pokemon: result.rows[0]
            });

        } catch (error) {
            console.error(error.message);
            res.status(500).json({
                message: 'Failed to add Pokémon.'
            });
        }
    });

    // UPDATE: Edit a Pokémon in the team
    router.put('/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const { nickname, notes } = req.body;

            if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
                return res.status(400).json({
                    message: 'Invalid Pokémon ID.'
                });
            }

            if (!nickname?.trim()) {
                return res.status(400).json({
                    message: 'Nickname is required.'
                });
            }

            const result = await db.query(
                `UPDATE pokemon_team
                SET nickname = $1, notes = $2
                WHERE id = $3
                RETURNING *`,
                [nickname.trim(), notes || null, Number(id)]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: 'Pokémon not found.'
                });
            }

            res.json({
                message: 'Pokémon updated successfully.',
                pokemon: result.rows[0]
            });

        } catch (error) {
            console.error(error.message);
            res.status(500).json({
                message: 'Failed to update Pokémon.'
            });
        }
    });

    // DELETE: Remove a Pokémon from the team
    router.delete('/:id', async (req, res) => {
        try {
            const { id } = req.params;

            if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
                return res.status(400).json({
                    message: 'Invalid Pokémon ID.'
                });
            }

            const result = await db.query(
                'DELETE FROM pokemon_team WHERE id = $1 RETURNING *',
                [Number(id)]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: 'Pokémon not found.'
                });
            }

            res.json({
                message: 'Pokémon removed successfully.',
                pokemon: result.rows[0]
            });

        } catch (error) {
            console.error(error.message);
            res.status(500).json({
                message: 'Failed to delete Pokémon.'
            });
        }
    });

    return router;
};