package com.project.casino.mapper;

import com.project.casino.dto.UserDto;

public interface UserMapper {
    int insertUser(UserDto user);
    UserDto findByEmail(String email);
    UserDto findById(Long userId);
    int countByEmail(String email);
    int countByNickname(String nickname);
    int updateLastLogin(Long userId);
}