import os

routes_dir = 'routes'

for filename in os.listdir(routes_dir):
    if not filename.endswith('.py'):
        continue
    
    filepath = os.path.join(routes_dir, filename)
    
    with open(filepath, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    
    new_lines = []
    i = 0
    fixed = 0
    
    while i < len(lines):
        line = lines[i]
        new_lines.append(line)
        
        # Check if this line is @token_required
        if line.strip() == '@token_required':
            # Look at next line
            if i + 1 < len(lines):
                next_line = lines[i + 1]
                # Check if next line is a def without current_user
                import re
                match = re.match(r'^(\s*def\s+\w+\s*\()([^)]*)\)\s*:', next_line)
                if match:
                    params = match.group(2).strip()
                    if 'current_user' not in params:
                        # Fix it
                        if params:
                            new_params = f'current_user, {params}'
                        else:
                            new_params = 'current_user'
                        fixed_line = next_line.replace(
                            match.group(0),
                            f'{match.group(1)}{new_params}):'
                        )
                        new_lines.append(fixed_line)
                        i += 2
                        fixed += 1
                        continue
        i += 1
    
    if fixed > 0:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.writelines(new_lines)
        print(f'✅ Fixed {fixed} function(s) in: {filename}')
    else:
        print(f'⏭️  OK: {filename}')

print('\n✅ All done! Restart backend now.')